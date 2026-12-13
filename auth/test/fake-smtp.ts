// A tiny SMTP server for tests (Node side): accepts AUTH PLAIN/LOGIN and records each message. Messages are readable
// as JSON over HTTP, so tests running inside workerd can inspect them with fetch.
import { createServer as createHttp } from "node:http";
import { once } from "node:events";
import { createServer, type AddressInfo, type Socket } from "node:net";

export interface Received {
  user: string | null;
  pass: string | null;
  from: string;
  to: string[];
  data: string;
}

function session(socket: Socket, received: Received[]) {
  const msg: Received = { user: null, pass: null, from: "", to: [], data: "" };
  let mode: "cmd" | "data" | "login-user" | "login-pass" = "cmd";
  let buffer = "";
  const say = (line: string) => socket.write(`${line}\r\n`);
  say("220 fake-smtp ready");
  socket.on("data", (chunk) => {
    buffer += chunk.toString("utf8");
    for (;;) {
      if (mode === "data") {
        const end = buffer.indexOf("\r\n.\r\n");
        if (end === -1) return;
        msg.data = buffer.slice(0, end);
        buffer = buffer.slice(end + 5);
        received.push({ ...msg, to: [...msg.to] });
        msg.to = [];
        mode = "cmd";
        say("250 queued");
        continue;
      }
      const nl = buffer.indexOf("\r\n");
      if (nl === -1) return;
      const line = buffer.slice(0, nl);
      buffer = buffer.slice(nl + 2);
      if (mode === "login-user") {
        msg.user = Buffer.from(line, "base64").toString();
        mode = "login-pass";
        say("334 UGFzc3dvcmQ6");
        continue;
      }
      if (mode === "login-pass") {
        msg.pass = Buffer.from(line, "base64").toString();
        mode = "cmd";
        say("235 ok");
        continue;
      }
      const [verb, ...rest] = line.split(" ");
      const arg = rest.join(" ");
      switch (verb.toUpperCase()) {
        case "EHLO":
          say("250-fake-smtp");
          say("250-AUTH PLAIN LOGIN");
          say("250 8BITMIME");
          break;
        case "HELO":
          say("250 fake-smtp");
          break;
        case "AUTH": {
          const [kind, initial] = arg.split(" ");
          if (kind.toUpperCase() === "PLAIN") {
            const [, user, pass] = Buffer.from(initial ?? "", "base64").toString().split("\0");
            msg.user = user;
            msg.pass = pass;
            say("235 ok");
          } else {
            mode = "login-user";
            say("334 VXNlcm5hbWU6");
          }
          break;
        }
        case "MAIL":
          msg.from = arg.replace(/^FROM:\s*/i, "");
          say("250 ok");
          break;
        case "RCPT":
          msg.to.push(arg.replace(/^TO:\s*/i, ""));
          say("250 ok");
          break;
        case "DATA":
          mode = "data";
          say("354 go ahead");
          break;
        case "QUIT":
          say("221 bye");
          socket.end();
          return;
        default:
          say("250 ok");
      }
    }
  });
  socket.on("error", () => {});
}

/** Starts the SMTP and inspection servers on free ports; both are unref'd so they never keep the test process alive. */
export async function startFakeSmtp(): Promise<{ smtpPort: number; httpPort: number }> {
  const received: Received[] = [];
  const smtp = createServer((socket) => session(socket, received));
  const http = createHttp((_req, res) => {
    res.setHeader("content-type", "application/json");
    res.end(JSON.stringify(received));
  });
  await once(smtp.listen(0, "127.0.0.1"), "listening");
  await once(http.listen(0, "127.0.0.1"), "listening");
  smtp.unref();
  http.unref();
  return { smtpPort: (smtp.address() as AddressInfo).port, httpPort: (http.address() as AddressInfo).port };
}
