const messages: Record<string, string> = {
  saved: "Changes saved.",
  created: "Created successfully.",
  updated: "Changes saved.",
  deleted: "Deleted.",
  published: "Published — the change is now live on the website.",
  drafted: "Saved as draft. It is not visible on the website yet.",
  reordered: "Order saved.",
  forbidden: "Your account does not have permission for that action.",
  required: "Please fill in all required fields.",
  invalid: "Some values are not valid. Please check the form.",
  "invalid-link": "One of the links is not valid. Use a page path like /about or a full https:// address.",
  duplicate: "That web address (slug) is already used. Choose another.",
  "in-use": "This file is still used on the website and was not deleted.",
  "not-found": "That record no longer exists.",
  "last-admin": "You cannot remove or deactivate the last active super administrator.",
};

export function AdminFeedback({ result, error }: { result?: string; error?: string }) {
  if (error) return <p className="admin-feedback is-error" role="alert">{messages[error] ?? "Something went wrong. Please try again."}</p>;
  if (result) return <p className="admin-feedback is-success" role="status">{messages[result] ?? "Done."}</p>;
  return null;
}
