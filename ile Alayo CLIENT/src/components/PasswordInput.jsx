import { useState } from "react"

// A password box with an eye button to show or hide what was typed.
// Used on Login, Register and Reset Password.
// formik: the form's formik object, name: "password" or "confirmPassword"
const PasswordInput = ({ formik, name, placeholder = "" }) => {
  const [showPassword, setshowPassword] = useState(false)

  const hasError = formik.touched[name] && formik.errors[name]

  return (
    <div className="ia-password">
      <input
        id={name}
        type={showPassword ? "text" : "password"}
        name={name}
        placeholder={placeholder}
        className={`form-control ${hasError ? "is-invalid" : ""}`}
        value={formik.values[name]}
        onChange={(e) => { formik.setStatus(undefined); formik.handleChange(e) }}
        onBlur={formik.handleBlur}
      />

      {/* EYE BUTTON: click to show the password, click again to hide it */}
      <button
        type="button"
        className="ia-password-eye"
        onClick={() => setshowPassword(!showPassword)}
        aria-label={showPassword ? "Hide password" : "Show password"}
        title={showPassword ? "Hide password" : "Show password"}
      >
        <i className={`bi ${showPassword ? "bi-eye-slash" : "bi-eye"}`}></i>
      </button>
    </div>
  )
}

export default PasswordInput
