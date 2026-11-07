import { defineTool } from "@/types/tool";

export default defineTool({
  id: "PDF-017",
  slug: "unlock-pdf",
  studio: "pdf",
  name: "Unlock PDF",
  title: "Unlock PDF – Remove a Known Password or Usage Restrictions",
  description:
    "Remove the password from a PDF you can open, or lift printing, copying and editing restrictions from your own files. Checks the security first.",
  category: "Security",
  priority: "P0",
  icon: "LockOpen",
  keywords: ["unlock pdf", "remove pdf password", "remove pdf restrictions", "pdf password remover", "decrypt pdf", "enable printing pdf", "remove pdf security"],
  intro:
    "Unlock PDF saves an unprotected copy of a PDF whose password you know, so you don't have to type it every time, and removes printing, copying and editing restrictions from documents you are allowed to change. It first shows how the file is protected: the encryption method, whether an open password is needed and which actions are restricted. The tool never guesses or cracks passwords; it only uses the one you enter.",
  howTo: [
    "Drop a protected PDF into the box and read its security summary.",
    "If it needs a password to open, type that password.",
    "If it only restricts printing or copying, confirm that you have the right to remove the restrictions.",
    "Click Unlock PDF and download the unprotected copy.",
  ],
  faq: [
    {
      q: "Can this tool recover a forgotten password?",
      a: "No. It does not guess or crack passwords. To remove an open password you must enter it; ask the person who sent the file if you don't have it.",
    },
    {
      q: "What is the difference between an open password and restrictions?",
      a: "An open (user) password is needed to view the document at all. Restrictions come from a permissions (owner) password: the file opens normally, but printing, copying or editing is blocked in readers that honor the settings.",
    },
    {
      q: "Why do I have to confirm before removing restrictions?",
      a: "Restrictions can be lifted without the permissions password because the file is readable by design, but the author may have set them for a reason. Only remove them from your own documents or with the owner's permission.",
    },
    {
      q: "Which encryption types are supported?",
      a: "Standard password security with RC4 (40 and 128-bit), AES-128 and AES-256, which covers files from Acrobat, Word, LibreOffice and most other software. Certificate-based security that requires a digital ID can't be removed.",
    },
    {
      q: "Is my password sent anywhere?",
      a: "No. The password and the PDF are only used in your browser to decrypt the file on your device.",
    },
  ],
  privacy: "local",
});
