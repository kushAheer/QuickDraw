import type { InputHTMLAttributes } from "react";

type FormFieldProps = InputHTMLAttributes<HTMLInputElement> & {
	label: string;
	hint?: string;
};

export function FormField({ label, hint, ...inputProps }: FormFieldProps) {
	return (
		<label className="field">
			<span>
				{label} {hint && <em>{hint}</em>}
			</span>
			<input {...inputProps} />
		</label>
	);
}
