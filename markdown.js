import { marked } from "marked";
import DOMPurify from "dompurify";
export function markdown(source) {
  const node = document.createElement("div");
  node.className = "markdown";
  node.innerHTML = DOMPurify.sanitize(marked.parse(source), {
    ALLOWED_TAGS: [
      "p",
      "br",
      "strong",
      "em",
      "h2",
      "h3",
      "blockquote",
      "code",
      "pre",
      "a",
      "ol",
      "ul",
      "li",
      "hr",
      "del",
    ],
    ALLOWED_ATTR: ["href", "title"],
    ALLOW_DATA_ATTR: false,
  });
  return node;
}
