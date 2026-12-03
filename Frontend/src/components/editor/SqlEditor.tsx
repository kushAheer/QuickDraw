import { useRef } from "react";
import type { KeyboardEvent, UIEvent } from "react";

const KEYWORDS = new Set([
	"select",
	"from",
	"where",
	"join",
	"inner",
	"left",
	"right",
	"full",
	"outer",
	"on",
	"group",
	"by",
	"order",
	"having",
	"limit",
	"offset",
	"as",
	"and",
	"or",
	"not",
	"in",
	"is",
	"null",
	"distinct",
	"case",
	"when",
	"then",
	"else",
	"end",
	"union",
	"all",
	"with",
	"asc",
	"desc",
	"count",
	"sum",
	"avg",
	"min",
	"max",
	"over",
	"partition",
	"between",
	"like",
	"exists",
]);

type TokenTone = "plain" | "keyword" | "string" | "number" | "comment";

type Token = { text: string; tone: TokenTone };

const TOKEN_PATTERN =
	/(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:[^']|'')*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;

function tokenize(sql: string): Token[] {
	const tokens: Token[] = [];
	let cursor = 0;

	for (const match of sql.matchAll(TOKEN_PATTERN)) {
		const index = match.index ?? 0;
		if (index > cursor)
			tokens.push({ text: sql.slice(cursor, index), tone: "plain" });

		const text = match[0];
		let tone: TokenTone = "plain";
		if (match[1]) tone = "comment";
		else if (match[2]) tone = "string";
		else if (match[3]) tone = "number";
		else if (KEYWORDS.has(text.toLowerCase())) tone = "keyword";

		tokens.push({ text, tone });
		cursor = index + text.length;
	}

	if (cursor < sql.length)
		tokens.push({ text: sql.slice(cursor), tone: "plain" });
	return tokens;
}

type SqlEditorProps = {
	value: string;
	onChange: (value: string) => void;
	onRun: () => void;
};

export function SqlEditor({ value, onChange, onRun }: SqlEditorProps) {
	const highlightRef = useRef<HTMLPreElement>(null);
	const gutterRef = useRef<HTMLDivElement>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);

	const lineCount = value.split("\n").length;

	const syncScroll = (event: UIEvent<HTMLTextAreaElement>) => {
		const { scrollTop, scrollLeft } = event.currentTarget;
		if (highlightRef.current) {
			highlightRef.current.scrollTop = scrollTop;
			highlightRef.current.scrollLeft = scrollLeft;
		}
		if (gutterRef.current) gutterRef.current.scrollTop = scrollTop;
	};

	const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
		if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
			event.preventDefault();
			onRun();
			return;
		}
		if (event.key === "Tab") {
			event.preventDefault();
			const input = event.currentTarget;
			const start = input.selectionStart;
			const end = input.selectionEnd;
			onChange(`${value.slice(0, start)}  ${value.slice(end)}`);
			requestAnimationFrame(() => {
				input.selectionStart = start + 2;
				input.selectionEnd = start + 2;
			});
		}
	};

	return (
		<div className="sql-editor">
			<div className="sql-gutter" ref={gutterRef} aria-hidden="true">
				{Array.from({ length: lineCount }, (_, index) => (
					<span key={index}>{index + 1}</span>
				))}
			</div>
			<div className="sql-surface">
				<pre
					className="sql-highlight"
					ref={highlightRef}
					aria-hidden="true"
				>
					{tokenize(value).map((token, index) =>
						token.tone === "plain" ? (
							token.text
						) : (
							<span
								key={index}
								className={`tok tok-${token.tone}`}
							>
								{token.text}
							</span>
						),
					)}
					{"\n"}
				</pre>
				<textarea
					ref={inputRef}
					className="sql-input"
					value={value}
					onChange={(event) => onChange(event.target.value)}
					onScroll={syncScroll}
					onKeyDown={handleKeyDown}
					spellCheck={false}
					autoCapitalize="off"
					autoCorrect="off"
					wrap="off"
					aria-label="SQL query editor"
				/>
			</div>
		</div>
	);
}
