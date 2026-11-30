"use client";

import { useActionState, useState } from "react";
import { submitEnquiryForm, type EnquiryFormState } from "@/app/enquiry-actions";

// Progressive enhancement: the form posts to a server action, so it works (via POST, never
// a URL query) even before JavaScript has loaded.
export function AdmissionEnquiryForm({ classes = [] }: { classes?: string[] }) {
	const [state, formAction, isPending] = useActionState<EnquiryFormState, FormData>(submitEnquiryForm, {});
	const [dismissedAt, setDismissedAt] = useState<number | undefined>();
	const [startedAt] = useState(() => Date.now());

	if (state.success && state.submittedAt !== dismissedAt) return <div className="contact-success" role="status"><span>✓</span><h3>Enquiry received</h3><p>Thank you. The school office will contact you.</p><button type="button" onClick={() => setDismissedAt(state.submittedAt)}>Send another enquiry</button></div>;

	return <form className="enquiry-form" action={formAction} method="post">
		<label className="enquiry-honeypot" aria-hidden="true">Website<input name="website" tabIndex={-1} autoComplete="off" /></label>
		<input type="hidden" name="startedAt" value={startedAt} />
		<label>Parent / Guardian Name<input name="guardianName" autoComplete="name" required maxLength={160} /></label>
		<label>Student Name<input name="studentName" autoComplete="off" required maxLength={160} /></label>
		<label>Phone<input name="phone" type="tel" autoComplete="tel" inputMode="tel" required minLength={10} maxLength={20} /></label>
		<label>Email (optional)<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
		<label>Class applying for{classes.length ? <select name="classGrade" defaultValue=""><option value="">Select a class</option>{classes.map((item) => <option key={item} value={item}>{item}</option>)}</select> : <input name="classGrade" maxLength={100} />}</label>
		<label>Message<textarea name="message" rows={4} required maxLength={5000} /></label>
		<p className="enquiry-privacy">Your details are only shared with the school office to respond to your enquiry.</p>
		{state.error && <p className="contact-form-error" role="alert">{state.error}</p>}
		<button className="button button-dark" type="submit" disabled={isPending}>{isPending ? "Submitting..." : "Submit enquiry"} <span aria-hidden="true">↗</span></button>
	</form>;
}
