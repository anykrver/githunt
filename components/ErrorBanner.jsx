import Button from "@/components/Button";

/**
 * Reusable inline error alert with optional retry button and secondary action.
 */
export default function ErrorBanner({
  title,
  message,
  onRetry,
  retryLabel = "Try again",
  secondaryAction = null,
  centered = false,
  className = "",
}) {
  return (
    <div
      role="alert"
      className={`rounded-lg border border-rose-300 bg-rose-50 p-5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 ${
        centered ? "text-center" : ""
      } ${className}`.trim()}
    >
      <p className="font-semibold">{title}</p>
      {message && <p className="mt-1">{message}</p>}
      {(onRetry || secondaryAction) && (
        <div
          className={`mt-3 flex flex-wrap gap-2 ${
            centered ? "justify-center" : ""
          }`}
        >
          {onRetry && (
            <Button variant="secondary" onClick={onRetry}>
              {retryLabel}
            </Button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
