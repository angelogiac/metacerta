import { useState } from "react";

export function useFormError() {
  const [error, setError] = useState("");
  const [invalid, setInvalid] = useState<string>();

  function clearError() {
    setInvalid(undefined);
    setError("");
  }

  function fieldProps(name: string) {
    return {
      name,
      "aria-invalid": invalid === name,
      "aria-describedby": invalid === name ? "form-error" : undefined,
      onChange: invalid === name ? clearError : undefined,
    };
  }

  return { error, setError, setInvalid, clearError, fieldProps };
}
