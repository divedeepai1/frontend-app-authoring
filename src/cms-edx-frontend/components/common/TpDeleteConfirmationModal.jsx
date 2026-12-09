import { useState } from "react"
import { X, AlertTriangle } from "lucide-react"
import { tpToast } from "./tpToast"
import "../../theme/teachers-portal-scope.css"

export default function TpDeleteConfirmationModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  itemName,
  confirmLabel = "Delete",
  cancelLabel = "Cancel",
  confirmButtonClassName = "tp-btn tp-btn-danger",
  iconColor = "#dc2626",
  /** Optional non-blocking action (e.g. download before delete). Does not close the modal. */
  secondaryLabel,
  onSecondary,
  secondaryButtonClassName = "tp-btn tp-btn-secondary",
}) {
  const [pending, setPending] = useState(false)
  const [secondaryPending, setSecondaryPending] = useState(false)

  if (!isOpen) return null

  const busy = pending || secondaryPending
  const showSecondary = Boolean(secondaryLabel && typeof onSecondary === "function")

  const handleConfirm = async () => {
    setPending(true)
    try {
      await Promise.resolve(onConfirm())
      onClose()
    } catch (err) {
      tpToast.error(err?.message || "Something went wrong. Please try again.")
    } finally {
      setPending(false)
    }
  }

  const handleSecondary = async () => {
    setSecondaryPending(true)
    try {
      await Promise.resolve(onSecondary())
    } catch (err) {
      tpToast.error(err?.message || "Something went wrong. Please try again.")
    } finally {
      setSecondaryPending(false)
    }
  }

  return (
    <div
      className="tp-modal-overlay tp-modal-overlay--stack"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose()
      }}
    >
      <div
        className="tp-modal-panel cms-tp-scope"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tp-del-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="tp-modal-header">
          <h2 id="tp-del-title" className="tp-modal-title">
            {title}
          </h2>
          <button type="button" className="tp-modal-close" onClick={onClose} disabled={busy} aria-label="Close">
            <X size={22} strokeWidth={2} />
          </button>
        </div>
        <div className="tp-modal-body">
          <div className="tp-modal-warn-row">
            <div className="tp-modal-warn-icon" aria-hidden>
              <AlertTriangle size={22} color={iconColor} strokeWidth={2} />
            </div>
            <div>
              <p className="tp-modal-text">{message}</p>
              {itemName ? <p className="tp-modal-item-name">&quot;{itemName}&quot;</p> : null}
            </div>
          </div>
        </div>
        <div className="tp-modal-footer">
          <button type="button" className="tp-btn tp-btn-secondary" onClick={onClose} disabled={busy}>
            {cancelLabel}
          </button>
          {showSecondary ? (
            <button
              type="button"
              className={secondaryButtonClassName}
              onClick={handleSecondary}
              disabled={busy}
            >
              {secondaryPending ? "Downloading…" : secondaryLabel}
            </button>
          ) : null}
          <button type="button" className={confirmButtonClassName} onClick={handleConfirm} disabled={busy}>
            {pending ? "Please wait…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}
