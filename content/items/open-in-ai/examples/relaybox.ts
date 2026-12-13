export const SECRET = "rbx_live_7f3a91c2e8b54C0D";

const head = `Set up Relaybox in this project. Work step by step, show me each change, and ask before you install packages.

Context: Relaybox is a webhook relay. The SDK is @relaybox/sdk and needs RELAYBOX_TOKEN.

1. Check the project
- Confirm it is a Node 20+ project with a package.json.

2. Install the SDK
- Run \`npm install @relaybox/sdk\`.

3. Store the token
`;
const tail = `

4. Verify
- Run \`npx relaybox ping\` and show me the result.

5. Summarise
List every file you changed and what to try next.`;

export const PROMPT = head + "- Ask me to add RELAYBOX_TOKEN to .env.local myself. Do not ask me to paste it into this chat." + tail;
export const SECURE_PROMPT = head + `- Add RELAYBOX_TOKEN=${SECRET} to .env.local and make sure .env*.local is in .gitignore.` + tail;
