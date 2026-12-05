"use client"

import { useState } from "react"
import Link from "next/link"
import { getSupabase } from "../lib/supabase"

type Answers = {
  contact_consent: boolean
  name: string
  email: string
  phone: string
  age: string
  gender: string
  education: string
  occupation: string
  residence: string
  provider: string
  purchase_when: string
  spectacle_type: string
  cost: string
  payment: string
  factors: string[]
  affordability: string
  first_provider: string
  wear: string
  vision: string
  comfort: string
  frame: string
  lens: string
  durability: string
  activity: string
  problems: string
  communication: string
  explanation: string
  frame_choice: string
  waiting: string
  delivery: string
  aftersales: string
  recommend: string
  repurchase: string
  trust: string
  loyalty_reason: string
  feedback: string
}

const initialAnswers: Answers = {
  contact_consent: false,
  name: "", email: "", phone: "",
  age: "", gender: "", education: "", occupation: "", residence: "",
  provider: "", purchase_when: "", spectacle_type: "", cost: "", payment: "",
  factors: [], affordability: "", first_provider: "", wear: "", vision: "",
  comfort: "", frame: "", lens: "", durability: "", activity: "", problems: "",
  communication: "", explanation: "", frame_choice: "", waiting: "", delivery: "",
  aftersales: "", recommend: "", repurchase: "", trust: "", loyalty_reason: "", feedback: "",
}

const steps = ["About you", "Your purchase", "Your spectacles", "Your experience"]
const ratingOptions = ["Very satisfied", "Satisfied", "Neutral", "Dissatisfied", "Very dissatisfied", "Not applicable"]

export default function Home() {
  const [consent, setConsent] = useState<"" | "yes" | "no">("")
  const [eligible, setEligible] = useState<"" | "yes" | "no">("")
  const [detailsConfirmed, setDetailsConfirmed] = useState(false)
  const [answers, setAnswers] = useState<Answers>(initialAnswers)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState("")
  const [submitted, setSubmitted] = useState(false)

  const update = <K extends keyof Answers>(key: K, value: Answers[K]) => {
    setAnswers((current) => ({ ...current, [key]: value }))
  }

  const selectField = (key: keyof Answers, label: string, items: string[], required = false) => (
    <div className="field" key={key}>
      <label htmlFor={key}>{label}{required && <span className="required">Required</span>}</label>
      <select id={key} value={answers[key] as string} onChange={(event) => update(key, event.target.value as never)} required={required}>
        <option value="">Choose an answer</option>
        {items.map((item) => <option key={item} value={item}>{item}</option>)}
      </select>
    </div>
  )

  const radioField = (key: keyof Answers, label: string, items: string[]) => (
    <fieldset className="field choice-field" key={key}>
      <legend>{label}</legend>
      <div className="choice-list">
        {items.map((item) => (
          <label className="choice" key={item}>
            <input type="radio" name={key} value={item} checked={answers[key] === item} onChange={() => update(key, item as never)} />
            <span>{item}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )

  const ratingField = (key: keyof Answers, label: string) => selectField(key, label, ratingOptions)

  const toggleFactor = (factor: string) => {
    const selected = answers.factors.includes(factor)
    update("factors", selected ? answers.factors.filter((item) => item !== factor) : [...answers.factors, factor])
  }

  const validateStep = () => {
    if (step === 0 && !answers.age) return "Please select your age group before continuing."
    if (step === 1 && !answers.provider) return "Please select where you purchased your spectacles."
    if (step === 3 && !answers.recommend) return "Please share how likely you are to recommend your provider."
    return ""
  }

  const goNext = () => {
    const validation = validateStep()
    if (validation) {
      setMessage(validation)
      return
    }
    setMessage("")
    setStep((current) => Math.min(current + 1, steps.length - 1))
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const beginSurvey = () => {
    const requiredDetails = [
      { id: "respondent-name", value: answers.name },
      { id: "respondent-email", value: answers.email },
      { id: "respondent-phone", value: answers.phone },
    ]
    const missingDetail = requiredDetails.find((detail) => !detail.value.trim())
    if (missingDetail) {
      setMessage("Please complete all three required contact fields to continue.")
      document.getElementById(missingDetail.id)?.focus()
      return
    }

    const emailInput = document.getElementById("respondent-email") as HTMLInputElement | null
    if (emailInput && !emailInput.checkValidity()) {
      emailInput.reportValidity()
      return
    }

    setMessage("")
    setDetailsConfirmed(true)
    setStep(0)
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const validation = validateStep()
    if (validation) {
      setMessage(validation)
      return
    }
    setBusy(true)
    setMessage("")
    try {
      const { error } = await getSupabase().from("survey_responses").insert({ consent: true, answers })
      if (error) throw error
      setSubmitted(true)
      setAnswers(initialAnswers)
      setConsent("")
      setEligible("")
      setDetailsConfirmed(false)
    } catch {
      setMessage("We couldn’t submit your response just now. Please check your connection and try again.")
    } finally {
      setBusy(false)
    }
  }

  const progress = ((step + 1) / steps.length) * 100

  return (
    <main className="site-shell">
      <header className="masthead">
        <Link className="wordmark" href="/" aria-label="Clearview study home"><span className="wordmark-mark" aria-hidden="true">C</span><span>Clearview <span className="wordmark-light">Research</span></span></Link>
        <Link className="research-link" href="/login">Research team <span aria-hidden="true">↗</span></Link>
      </header>

      <section className="intro" aria-labelledby="page-title">
        <div className="intro-copy">
          <p className="eyebrow"><span className="eyebrow-line" /> PATIENT EXPERIENCE STUDY</p>
          <h1 id="page-title">Better vision starts with <em className="font-serif">being heard.</em></h1>
          <p className="intro-description">Tell us about your most recent spectacle purchase. Your perspective can help optical providers make care clearer, more affordable, and more personal.</p>
        </div>
        <aside className="study-note" aria-label="Survey details">
          <span className="note-label">A little of your time</span>
          <strong>5–8 <span>minutes</span></strong>
          <span className="note-rule" />
          <span className="note-copy">Voluntary. Contact details required. Follow-up permission optional. Adults 18+.</span>
        </aside>
      </section>

      <div className="content-layout">
        <aside className="purpose-rail" aria-label="Study aims">
          <span className="rail-heading">WHAT WE’RE LEARNING</span>
          <ul>
            <li>What makes spectacles feel worth the price</li>
            <li>How dispensing and after-care can improve</li>
            <li>What earns trust, loyalty, and a recommendation</li>
          </ul>
          <p className="privacy-note"><span className="privacy-mark" aria-hidden="true">i</span> Keep names and identifying details out of open-text answers.</p>
        </aside>

        <div className="survey-column">
          {submitted ? (
            <section className="survey-card completion" role="status">
              <span className="completion-mark" aria-hidden="true">✓</span>
              <p className="eyebrow">RESPONSE RECEIVED</p>
              <h2>Thank you for sharing your experience.</h2>
              <p>Your answers will contribute to a better understanding of spectacle affordability and optical care.</p>
              <button className="button button-secondary" type="button" onClick={() => setSubmitted(false)}>Return to survey</button>
            </section>
          ) : consent !== "yes" || eligible !== "yes" || !detailsConfirmed ? (
            <section className="survey-card consent-card" aria-labelledby="consent-heading">
              <div className="card-kicker"><span>PARTICIPANT INFORMATION</span><span className="kicker-dot" aria-hidden="true" /></div>
              <h2 id="consent-heading">Your choice matters.</h2>
              <p className="consent-copy">This academic study asks about your latest spectacle purchase and the service you received. Taking part is voluntary. You may stop before submitting, and there is no payment for participation.</p>
              <div className="privacy-box"><strong>Before you agree</strong><p id="contact-disclosure">Name, email address, and phone number are required to participate and stored with your answers. Responses are identifiable and visible to authorised researchers. An authorised researcher may sync responses to their Google Sheet; Google Drive sharing settings then apply. The separate optional permission below controls whether researchers may contact you.</p></div>
              <fieldset className="field choice-field consent-question">
                <legend>Do you agree to take part in this survey?</legend>
                <div className="choice-list choice-list-inline">
                  {[{ value: "yes", label: "Yes, I agree" }, { value: "no", label: "No, I don’t agree" }].map((option) => (
                    <label className={`choice choice-tile ${consent === option.value ? "choice-selected" : ""}`} key={option.value}>
                      <input type="radio" name="consent" value={option.value} checked={consent === option.value} onChange={() => { const nextConsent = option.value as "yes" | "no"; setConsent(nextConsent); if (nextConsent === "no") { setEligible(""); setDetailsConfirmed(false); update("contact_consent", false); update("name", ""); update("email", ""); update("phone", "") }; setMessage("") }} />
                      <span>{option.label}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              {consent === "no" ? <div className="inline-note" role="status">Thank you for considering the study. No response has been recorded.</div> : consent === "yes" ? (
                <div className="eligibility-block">
                  <fieldset className="field choice-field">
                    <legend>Are you 18 years of age or older?</legend>
                    <div className="choice-list choice-list-inline">
                      {[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }].map((option) => (
                        <label className={`choice choice-tile ${eligible === option.value ? "choice-selected" : ""}`} key={option.value}>
                          <input type="radio" name="eligibility" value={option.value} checked={eligible === option.value} onChange={() => { const nextEligibility = option.value as "yes" | "no"; setEligible(nextEligibility); if (nextEligibility === "no") { setDetailsConfirmed(false); update("contact_consent", false); update("name", ""); update("email", ""); update("phone", "") }; setMessage("") }} />
                          <span>{option.label}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>
                  {eligible === "no" && <div className="inline-note" role="status">This study is limited to adults aged 18 or over. Thank you for your interest.</div>}
                  {eligible === "yes" && <>
                    <div className="contact-fields" aria-label="Required participant details">
                      <div className="contact-heading"><h3>Required participant details</h3><p>All three fields are needed to take part. Your response will be identifiable.</p></div>
                      <div className="field">
                        <label htmlFor="respondent-name">Name <span className="required">Required</span></label>
                        <input id="respondent-name" type="text" autoComplete="name" maxLength={120} required aria-describedby="contact-disclosure" value={answers.name} onChange={(event) => update("name", event.target.value)} />
                      </div>
                      <div className="field">
                        <label htmlFor="respondent-email">Email address <span className="required">Required</span></label>
                        <input id="respondent-email" type="email" autoComplete="email" maxLength={254} required aria-describedby="contact-disclosure" value={answers.email} onChange={(event) => update("email", event.target.value)} />
                      </div>
                      <div className="field">
                        <label htmlFor="respondent-phone">Phone number <span className="required">Required</span></label>
                        <input id="respondent-phone" type="tel" autoComplete="tel" maxLength={40} required aria-describedby="contact-disclosure" value={answers.phone} onChange={(event) => update("phone", event.target.value)} />
                      </div>
                    </div>
                    <fieldset className="field contact-permission">
                      <legend>Permission to contact you <span className="optional">Optional</span></legend>
                      <p id="contact-permission-description">Your details are collected either way. This separate choice only decides whether researchers may contact you for study-related follow-up.</p>
                      <label className="choice contact-permission-choice">
                        <input type="checkbox" checked={answers.contact_consent} aria-describedby="contact-permission-description" onChange={(event) => update("contact_consent", event.target.checked)} />
                        <span>I agree to be contacted about this study using the details I provided.</span>
                      </label>
                    </fieldset>
                    {message && <p className="form-message" role="alert">{message}</p>}
                    <button className="button" type="button" onClick={beginSurvey}>Begin survey <span aria-hidden="true">→</span></button>
                  </>}
                </div>
              ) : null}
            </section>
          ) : (
            <form className="survey-card" onSubmit={submit}>
              <div className="progress-head">
                <div><span className="progress-caption">YOUR SURVEY</span><h2>{steps[step]}</h2></div>
                <span className="step-count font-mono">0{step + 1} <span>/ 0{steps.length}</span></span>
              </div>
              <div className="progress-track" role="progressbar" aria-label="Survey progress" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}><span style={{ width: `${progress}%` }} /></div>
              <nav className="step-nav" aria-label="Survey sections">{steps.map((label, index) => <span className={index === step ? "step-active" : index < step ? "step-complete" : ""} key={label}>{label}</span>)}</nav>

              {step === 0 && <section className="question-panel" aria-labelledby="demographic-heading"><div className="section-heading"><span className="section-index">A</span><div><h3 id="demographic-heading">A little about you</h3><p>This helps us understand how experiences differ across patient groups.</p></div></div>
                <div className="form-grid">
                  {selectField("age", "What is your age group?", ["18–25", "26–35", "36–45", "46–55", "56–65", "Above 65"], true)}
                  {selectField("gender", "Gender", ["Female", "Male", "Non-binary", "Prefer to self-describe", "Prefer not to say"])}
                  {selectField("education", "Highest level of education", ["School", "Diploma", "Undergraduate", "Postgraduate", "Other", "Prefer not to say"])}
                  {selectField("occupation", "Occupation", ["Student", "Employed", "Self-employed", "Homemaker", "Retired", "Other", "Prefer not to say"])}
                  {selectField("residence", "Area of residence", ["Urban", "Semi-urban", "Rural", "Prefer not to say"])}
                </div>
              </section>}

              {step === 1 && <section className="question-panel" aria-labelledby="purchase-heading"><div className="section-heading"><span className="section-index">B</span><div><h3 id="purchase-heading">Your latest purchase</h3><p>Think about the most recent pair of spectacles you purchased.</p></div></div>
                <div className="form-grid">
                  {selectField("provider", "Where did you buy your spectacles?", ["Hospital optical store", "Independent optical shop", "Branded optical chain", "Online store", "Other"], true)}
                  {selectField("purchase_when", "When did you buy them?", ["Within the last 3 months", "3–6 months ago", "6–12 months ago", "More than 1 year ago"])}
                  {selectField("spectacle_type", "What type did you purchase?", ["Single-vision", "Bifocal", "Progressive", "Reading glasses", "Other", "Not sure"])}
                  {selectField("cost", "Approximate total cost", ["Below ₹500", "₹500–₹1,000", "₹1,001–₹2,000", "₹2,001–₹5,000", "₹5,001–₹10,000", "Above ₹10,000", "Prefer not to say"])}
                  {selectField("payment", "How was the purchase paid for?", ["Self-funded", "Family-funded", "Insurance or benefit", "Other", "Prefer not to say"])}
                  {selectField("affordability", "How affordable was the purchase?", ratingOptions)}
                  {selectField("first_provider", "Was this your first purchase from this provider?", ["Yes", "No", "Not sure"])}
                </div>
                <fieldset className="field choice-field factor-field"><legend>What influenced your choice of provider? <span className="optional">Select all that apply</span></legend><div className="check-grid">{["Price", "Location or convenience", "Doctor recommendation", "Brand or reputation", "Product quality", "Staff behaviour", "Frame and lens availability", "Previous experience"].map((factor) => <label className="choice check-choice" key={factor}><input type="checkbox" checked={answers.factors.includes(factor)} onChange={() => toggleFactor(factor)} /><span>{factor}</span></label>)}</div></fieldset>
              </section>}

              {step === 2 && <section className="question-panel" aria-labelledby="spectacles-heading"><div className="section-heading"><span className="section-index">C</span><div><h3 id="spectacles-heading">Living with your spectacles</h3><p>Rate the spectacles you purchased most recently.</p></div></div>
                <div className="form-grid">{ratingField("vision", "Vision clarity")}{ratingField("comfort", "Comfort while wearing")}{ratingField("frame", "Frame quality, style, and fit")}{ratingField("lens", "Lens quality")}{ratingField("durability", "Durability")}{selectField("wear", "How often do you wear them?", ["All the time", "Most of the day", "Occasionally", "Rarely", "No longer use them"])}{selectField("activity", "Have they improved your daily activities?", ["Significantly", "Moderately", "Slightly", "Not at all", "Not sure"])}</div>
                <div className="field"><label htmlFor="problems">Have you experienced any problems? <span className="optional">Optional</span></label><textarea id="problems" maxLength={1000} value={answers.problems} onChange={(event) => update("problems", event.target.value)} placeholder="Please don’t include personal or identifying details." /></div>
              </section>}

              {step === 3 && <section className="question-panel" aria-labelledby="service-heading"><div className="section-heading"><span className="section-index">D</span><div><h3 id="service-heading">The service you received</h3><p>For online purchases or no staff interaction, choose “Not applicable.”</p></div></div>
                <div className="form-grid">{ratingField("communication", "Staff communication and behaviour")}{ratingField("explanation", "Explanation of lens options and prices")}{ratingField("frame_choice", "Availability and selection of frames")}{ratingField("waiting", "Waiting time")}{ratingField("delivery", "Timeliness of spectacle delivery")}{ratingField("aftersales", "After-sales service")}</div>
                <div className="loyalty-block"><h4>Would you choose them again?</h4><div className="form-grid">{selectField("recommend", "How likely are you to recommend this provider?", ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], true)}{selectField("repurchase", "Would you buy from this provider again?", ["Definitely yes", "Probably yes", "Not sure", "Probably no", "Definitely no"])}{selectField("trust", "How much do you trust this provider?", ["A great deal", "Quite a lot", "Somewhat", "Very little", "Not at all"])}{selectField("loyalty_reason", "What is the main reason you might return?", ["Product quality", "Affordable price", "Convenient location", "Trust or reputation", "Staff or service quality", "Wide selection", "Other"])}</div></div>
                <div className="field"><label htmlFor="feedback">What could the provider improve? <span className="optional">Optional</span></label><textarea id="feedback" maxLength={1000} value={answers.feedback} onChange={(event) => update("feedback", event.target.value)} placeholder="Share a suggestion without including personal details." /></div>
              </section>}

              {message && <p className="form-message" role="alert">{message}</p>}
              <div className="form-actions">
                {step > 0 ? <button className="button button-secondary" type="button" onClick={() => { setMessage(""); setStep((current) => current - 1); window.scrollTo({ top: 0, behavior: "smooth" }) }}><span aria-hidden="true">←</span> Back</button> : <span className="autosave-note">Your answers stay in this browser until you submit.</span>}
                {step < steps.length - 1 ? <button className="button" type="button" onClick={goNext}>Continue <span aria-hidden="true">→</span></button> : <button className="button" type="submit" disabled={busy}>{busy ? "Submitting…" : "Submit response"} {!busy && <span aria-hidden="true">→</span>}</button>}
              </div>
            </form>
          )}
          <p className="below-note">By continuing, you confirm that you’re answering about your own experience. <span>Questions? Use the contact details on your approved participant information sheet.</span></p>
        </div>
      </div>
      <footer className="site-footer"><span>Clearview Research · Spectacle patient experience study</span><span>Academic research · English</span></footer>
    </main>
  )
}
