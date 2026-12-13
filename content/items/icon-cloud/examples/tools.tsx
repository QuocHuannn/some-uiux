import { Bell, BookOpen, Calendar, Cloud, Code, CreditCard, Database, FileText, Folder, GitBranch, Globe, Headset, Image as ImageIcon, Kanban, Lock, Mail, Map, MessageSquare, Mic, Phone, Receipt, Search, Sheet, Terminal, Users, Video, Webhook } from "lucide-react";
import type { IconCloudItem } from "@/components/ui/some-uiux/icon-cloud/icon-cloud";

/** Tools an agent can connect to, named by what they do (neutral glyphs, no product marks). */
export const TOOLS: (IconCloudItem & { note: string })[] = [
  { id: "mail", label: "Email", icon: <Mail />, note: "Reads threads and drafts replies for review." },
  { id: "calendar", label: "Calendar", icon: <Calendar />, note: "Finds free slots and books meetings." },
  { id: "database", label: "Database", icon: <Database />, note: "Runs read-only queries you allow." },
  { id: "docs", label: "Docs", icon: <FileText />, note: "Searches and cites your team's pages." },
  { id: "files", label: "Files", icon: <Folder />, note: "Opens shared folders and attachments." },
  { id: "chat", label: "Team chat", icon: <MessageSquare />, note: "Posts summaries to a channel." },
  { id: "sheets", label: "Spreadsheets", icon: <Sheet />, note: "Reads ranges and appends rows." },
  { id: "images", label: "Images", icon: <ImageIcon />, note: "Describes and tags uploads." },
  { id: "web", label: "Web search", icon: <Globe />, note: "Looks things up and links its sources." },
  { id: "code", label: "Code review", icon: <Code />, note: "Comments on changes and suggests fixes." },
  { id: "shell", label: "Sandbox shell", icon: <Terminal />, note: "Runs commands in an isolated sandbox." },
  { id: "storage", label: "Object storage", icon: <Cloud />, note: "Lists, reads and writes buckets." },
  { id: "vault", label: "Secrets", icon: <Lock />, note: "Uses keys without ever showing them." },
  { id: "billing", label: "Billing", icon: <CreditCard />, note: "Looks up invoices and plan limits." },
  { id: "alerts", label: "Alerts", icon: <Bell />, note: "Opens and resolves incidents." },
  { id: "search", label: "Site search", icon: <Search />, note: "Queries your own search index." },
  { id: "voice", label: "Voice", icon: <Mic />, note: "Transcribes calls and voice notes." },
  { id: "video", label: "Meetings", icon: <Video />, note: "Joins calls and writes the notes." },
  { id: "maps", label: "Maps", icon: <Map />, note: "Geocodes addresses and plans routes." },
  { id: "kb", label: "Help center", icon: <BookOpen />, note: "Answers from published articles." },
  { id: "git", label: "Repositories", icon: <GitBranch />, note: "Opens branches and pull requests." },
  { id: "hooks", label: "Webhooks", icon: <Webhook />, note: "Starts runs when an event arrives." },
  { id: "crm", label: "Contacts", icon: <Users />, note: "Updates people and companies." },
  { id: "phone", label: "Phone", icon: <Phone />, note: "Places and logs outbound calls." },
  { id: "tasks", label: "Task board", icon: <Kanban />, note: "Creates and moves cards." },
  { id: "receipts", label: "Expenses", icon: <Receipt />, note: "Reads receipts into expense lines." },
  { id: "support", label: "Support inbox", icon: <Headset />, note: "Triages tickets and drafts answers." },
];
