import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import { Table, TableRow, TableHeader, TableCell } from "@tiptap/extension-table";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import { TextStyle } from "@tiptap/extension-text-style";
import UnderlineExtension from "@tiptap/extension-underline";
import Color from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Placeholder from "@tiptap/extension-placeholder";
import CodeBlockLowlight from "@tiptap/extension-code-block-lowlight";
import { all, createLowlight } from "lowlight";
import {
  Bold, Italic, Underline, Strikethrough, Heading1, Heading2, Heading3,
  List, ListOrdered, Quote, Code2, Link2, ImagePlus, Table2, AlignLeft,
  AlignCenter, AlignRight, Highlighter, Undo2, Redo2, Minus, Copy,
  Type, Palette, RemoveFormatting,
} from "lucide-react";
import "./RichTextEditor.css";

const lowlight = createLowlight(all);
const LANGUAGES = ["plaintext", "javascript", "typescript", "python", "html", "css", "json", "bash", "sql", "jsx", "tsx", "java", "cpp", "c"];

function ToolButton({ title, active, disabled, onClick, children }) {
  return <button type="button" title={title} aria-label={title} disabled={disabled} onClick={onClick}
    className={`en-editor-button ${active ? "is-active" : ""}`}>
    {children}
  </button>;
}

export default function RichTextEditor({ value = "", onChange, minHeight = 480, disabled = false, placeholder = "Start writing your content..." }) {
  const editor = useEditor({
    editable: !disabled,
    extensions: [
      StarterKit.configure({ codeBlock: false }),
      CodeBlockLowlight.configure({ lowlight, defaultLanguage: "plaintext" }),
      Image.configure({ inline: false, allowBase64: false }),
      Table.configure({ resizable: true }), TableRow, TableHeader, TableCell,
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      Highlight.configure({ multicolor: true }), TextStyle, UnderlineExtension, Color, FontFamily,
      Placeholder.configure({ placeholder }),
    ],
    content: value || "",
    onUpdate: ({ editor: current }) => onChange?.(current.getHTML()),
    editorProps: { attributes: { class: "en-editor-prose", spellcheck: "true" } },
  });

  useEffect(() => {
    if (!editor) return;
    const current = editor.getHTML();
    if ((value || "") !== current) editor.commands.setContent(value || "", { emitUpdate: false });
  }, [value, editor]);
  useEffect(() => { editor?.setEditable(!disabled); }, [disabled, editor]);

  if (!editor) return <div className="en-editor-loading">Preparing writing workspace...</div>;

  const addLink = () => {
    const previous = editor.getAttributes("link").href || "https://";
    const url = window.prompt("Enter the link URL", previous);
    if (url === null) return;
    if (!url.trim()) editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };
  const addImage = () => {
    const url = window.prompt("Paste the image URL (https://...)");
    if (url?.trim()) editor.chain().focus().setImage({ src: url.trim(), alt: "" }).run();
  };
  const addTable = () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  const insertCode = () => editor.chain().focus().toggleCodeBlock({ language: "plaintext" }).run();
  const copyCode = async () => {
    const { $from } = editor.state.selection;
    let node = $from.parent;
    if (node.type.name !== "codeBlock") {
      for (let depth = $from.depth; depth > 0; depth--) {
        const parent = $from.node(depth);
        if (parent.type.name === "codeBlock") { node = parent; break; }
      }
    }
    const text = node.type.name === "codeBlock" ? node.textContent : editor.state.selection.empty ? "" : editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to, "\n");
    if (!text) { window.alert("Place your cursor inside a code block or select code first."); return; }
    try { await navigator.clipboard.writeText(text); window.alert("Code copied."); }
    catch { window.alert("Clipboard access was blocked by your browser."); }
  };
  const setLanguage = (language) => editor.chain().focus().updateAttributes("codeBlock", { language }).run();
  const activeLanguage = editor.getAttributes("codeBlock").language || "plaintext";

  return <section className={`en-rich-editor ${disabled ? "is-disabled" : ""}`}>
    <div className="en-editor-toolbar" role="toolbar" aria-label="Text formatting toolbar">
      <ToolButton title="Paragraph" active={editor.isActive("paragraph")} onClick={() => editor.chain().focus().setParagraph().run()}><Type size={17}/></ToolButton>
      <ToolButton title="Heading 1" active={editor.isActive("heading", { level: 1 })} onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}><Heading1 size={18}/></ToolButton>
      <ToolButton title="Heading 2" active={editor.isActive("heading", { level: 2 })} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={18}/></ToolButton>
      <ToolButton title="Heading 3" active={editor.isActive("heading", { level: 3 })} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={18}/></ToolButton>
      <span className="en-editor-divider"/>
      <ToolButton title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={17}/></ToolButton>
      <ToolButton title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={17}/></ToolButton>
      <ToolButton title="Underline" active={editor.isActive("underline")} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={17}/></ToolButton>
      <ToolButton title="Strikethrough" active={editor.isActive("strike")} onClick={() => editor.chain().focus().toggleStrike().run()}><Strikethrough size={17}/></ToolButton>
      <ToolButton title="Highlight" active={editor.isActive("highlight")} onClick={() => editor.chain().focus().toggleHighlight().run()}><Highlighter size={17}/></ToolButton>
      <label className="en-editor-color" title="Text color"><Palette size={16}/><input type="color" onChange={e => editor.chain().focus().setColor(e.target.value).run()} aria-label="Text color"/></label>
      <select className="en-editor-select" aria-label="Font family" defaultValue="" onChange={e => e.target.value && editor.chain().focus().setFontFamily(e.target.value).run()}><option value="">Font</option><option value="Arial">Arial</option><option value="Georgia">Georgia</option><option value="Times New Roman">Times New Roman</option><option value="Verdana">Verdana</option></select>
      <span className="en-editor-divider"/>
      <ToolButton title="Bulleted list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={18}/></ToolButton>
      <ToolButton title="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={18}/></ToolButton>
      <ToolButton title="Blockquote" active={editor.isActive("blockquote")} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={17}/></ToolButton>
      <ToolButton title="Align left" active={editor.isActive({ textAlign: "left" })} onClick={() => editor.chain().focus().setTextAlign("left").run()}><AlignLeft size={17}/></ToolButton>
      <ToolButton title="Align center" active={editor.isActive({ textAlign: "center" })} onClick={() => editor.chain().focus().setTextAlign("center").run()}><AlignCenter size={17}/></ToolButton>
      <ToolButton title="Align right" active={editor.isActive({ textAlign: "right" })} onClick={() => editor.chain().focus().setTextAlign("right").run()}><AlignRight size={17}/></ToolButton>
      <span className="en-editor-divider"/>
      <ToolButton title="Insert link" active={editor.isActive("link")} onClick={addLink}><Link2 size={17}/></ToolButton>
      <ToolButton title="Insert image from URL" onClick={addImage}><ImagePlus size={17}/></ToolButton>
      <ToolButton title="Insert table" onClick={addTable}><Table2 size={17}/></ToolButton>
      <ToolButton title="Insert code block" active={editor.isActive("codeBlock")} onClick={insertCode}><Code2 size={17}/></ToolButton>
      <ToolButton title="Copy code / selection" onClick={copyCode}><Copy size={17}/></ToolButton>
      <ToolButton title="Horizontal line" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={17}/></ToolButton>
      <ToolButton title="Clear formatting" onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}><RemoveFormatting size={17}/></ToolButton>
      <span className="en-editor-divider"/>
      <ToolButton title="Undo" disabled={!editor.can().undo()} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={17}/></ToolButton>
      <ToolButton title="Redo" disabled={!editor.can().redo()} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={17}/></ToolButton>
      {editor.isActive("codeBlock") && <select className="en-editor-select" aria-label="Code language" value={activeLanguage} onChange={e => setLanguage(e.target.value)}>{LANGUAGES.map(lang => <option key={lang} value={lang}>{lang}</option>)}</select>}
    </div>
    <EditorContent editor={editor} style={{ "--en-editor-min-height": `${minHeight}px` }}/>
    <div className="en-editor-footer"><span>Rich-text editor</span><span>{editor.storage.characterCount?.words?.() ?? editor.getText().trim().split(/\s+/).filter(Boolean).length} words · {editor.getText().length} characters</span></div>
  </section>;
}
