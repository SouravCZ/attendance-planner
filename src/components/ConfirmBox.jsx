import { useEffect, useId, useRef } from 'react';

export default function ConfirmBox({
  open,
  title = 'Confirm action',
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const result = dialog.returnValue;
    dialog.returnValue = '';
    if (result === 'confirm') {
      onConfirm?.();
    } else {
      onCancel?.();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      aria-labelledby={titleId}
      onClose={handleClose}
    >
      <h1 id={titleId} className="dialog-title">
        {title}
      </h1>
      <p className="dialog-message">{message}</p>
      <form method="dialog" className="dialog-actions">
        <button type="submit" value="cancel" className="btn" autoFocus>
          {cancelLabel}
        </button>
        <button
          type="submit"
          value="confirm"
          className={`btn ${destructive ? 'btn-danger' : 'btn-primary'}`}
        >
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
