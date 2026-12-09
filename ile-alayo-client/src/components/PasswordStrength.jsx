// Strength bar + checklist under the password box on the Register page.
// Each rule turns green once the password meets it.
const PasswordStrength = ({ password }) => {
  const rules = [
    { label: "8+ characters", passed: password.length >= 8 },
    { label: "Capital letter", passed: /[A-Z]/.test(password) },
    { label: "Small letter", passed: /[a-z]/.test(password) },
    { label: "Number", passed: /[0-9]/.test(password) },
    { label: "Symbol (!@#$...)", passed: /[^A-Za-z0-9]/.test(password) }
  ]

  // count how many rules are met
  let score = 0
  for (let i = 0; i < rules.length; i++) {
    if (rules[i].passed) {
      score = score + 1
    }
  }

  let strength = "weak"
  let strengthText = "Weak"
  if (score == 5) {
    strength = "strong"
    strengthText = "Strong"
  } else if (score >= 3) {
    strength = "okay"
    strengthText = "Almost there"
  }

  return (
    <div className="ia-strength">
      {/* BAR */}
      <div className="ia-strength-track">
        <div className={`ia-strength-bar ${strength}`} style={{ width: `${score * 20}%` }}></div>
      </div>
      <small className={`ia-strength-text ${strength}`}>{strengthText}</small>

      {/* CHECKLIST */}
      <ul className="ia-strength-list">
        {rules.map((rule) => (
          <li key={rule.label} className={rule.passed ? "passed" : ""}>
            <i className={`bi ${rule.passed ? "bi-check-circle-fill" : "bi-circle"}`}></i> {rule.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

export default PasswordStrength
