# Job Application Command Center & Interview Prep

A centralized reference guide for all job applications submitted, including full job descriptions, application dates, tailored angles, and key talking points for recruiter phone screens.

## Master Resume, Job-Board Target Sweet Spot & Guardrails (Updated December 5, 2026)
* **Primary Career, Git & Job-Board Email:** `hello@michaelpragsdale.com` (`hireme@michaelpragsdale.com` retained solely as a forwarding alias; `michael.ragsdale@raggiesoft.com` retired from Git commits and job boards as a personal-only inbox; Microsoft Bookings scheduling links intentionally omitted while paused).
* **Job-Portal Phone Policy:** Public web/CDN resumes (`michaelpragsdale.com` / `assets.raggiesoft.com`) stay email-only. When generating resumes directly for ATS/job portals, run `./build-resume.sh --portal` (which reads `_resume/portal-contact-profile.md` and outputs strictly to local `_resume/resumes/`, enforcing USAJOBS.gov's `<= 2`-page ceiling).
* **Target Job-Board Sweet Spot (Going Forward):**
  1. **Mid-Level Full-Stack / Web Developer** (`PHP`, `TypeScript`, `Angular` / `React` / `Svelte`, `REST/JSON APIs`, or `C# / .NET`)
  2. **Code-Level Web Accessibility / UI Engineer** (`WCAG 2.1/2.2 AA`, `ADA Title II` & `Revised Section 508` web criteria, semantic `HTML5`, `WAI-ARIA`, JS focus management, `SARIF 2.1.0` / `VPAT 2.5` tooling, manual `JAWS` / `NVDA` / `VoiceOver`, `Deque axe` — **strictly source-code & web architecture, never back-office PDF or Captivate seats**)
  3. **Higher-Education & Municipal Web / LMS / Software Engineering Roles** (leveraging the Commonwealth of Virginia **Alternative Hiring Process / AHP** under DHRM Policy 2.10 wherever applicable)
  4. **W-2 Federal / Enterprise Web, Desktop & Developer-Tooling Roles** (`VA`, `DoD`, shipbuilding/defense IT, or civilian software teams in Hampton Roads on-site/hybrid or Virginia remote — including `C# / .NET`, `Win32 C++`, and enterprise `MSI` / application-packaging engineering unlocked by **RaggieSoft Studio**)
  * *Skip 7–10+ year senior commercial SaaS postings (such as Calendly / Seeq) and skip LPTA PDF/eLearning remediation postings.*
* **Strict Content Constraint — Public Trust (6C), Employment History, & Code-Level Web Accessibility Framing:**
  * Never include short-term 2022 contractor history on any resume, cover letter, or portfolio page; anchor work history strictly on **RaggieSoft Media**, **City of Virginia Beach**, **Old Dominion University (ODU Online)**, and **Dominion Enterprises**.
  * Never claim an `"active"` security clearance or refer to Public Trust as a national security clearance. When federal vetting history is relevant, list it strictly as **`Prior Federal Public Trust (6C) Adjudication`** without tying it to an employer (or omit if targeting pure commercial web roles).
  * **Code-Level Web Accessibility ONLY (Avoiding the PDF/Captivate Recruiter Trap):** Never use standalone phrases like `"Section 508 Remediation"`, `"Document Accessibility"`, `"PDF Remediation"`, or `"508 Specialist"`; always pair `"Section 508"` with web/code qualifiers (`"Code-Level WCAG 2.1/2.2 AA & Section 508 Web Accessibility"`, `"Source-Level Web & LMS Accessibility Compliance"`), and never list Acrobat Pro, PDF tag-tree editing, Captivate, SCORM, or Trusted Tester in skills, JSON, or prose.
* **Grounded Primary Headline:** `Full-Stack Web Developer & Web Accessibility Engineer` (replacing `Section 508 Specialist` / `Principal Systems Architect`; RaggieSoft Media framed transparently as `Independent Full-Stack Web Developer & Open-Source Maintainer`).
* **Master Resume Source:** `raggiesoft-assets/portfolio/documents/resume/mragsdale-resume.md`. Public web/CDN exposes **PDF only** (preventing third-party recruiter tampering/re-editing), while `./build-resume.sh` and `./build-resume.sh --portal` compile clean single-column `.docx` copies strictly into local `_resume/resumes/` for ATS portals that reject PDF.
* **Portfolio Alignment (`michaelpragsdale.com`, `raggiesoftstudio.com` & `raggiesoft.dev`):** Synchronized in 1:1 lockstep: `michaelpragsdale.com` serves recruiters and hiring managers (`49` pre-rendered routes ordered Experience → 7 Case Studies [incl. `CASE-07` Runebreaker Studio dogfooding] → 21 Web Apps → CI/CD → Education, plus `/raggiesoft-studio`), `raggiesoftstudio.com` (`Astro + Tailwind CSS v4`) addresses enterprise purchasing decision-makers, InfoSec/VRM reviewers, and Section 508 compliance leads (`Common Paper SLA v1.1`, `/trust` SHA-256 ledger, `Installer Studio Open Technical Preview`, `MPL-2.0` Prism/Capsule, `VPAT 2.5`), and `raggiesoft.dev` (`Alpine.js + TS`) hosts open-source MIT compilers (`RaggieScript`, `Fin#`), `/ui-shell`, and `CC BY 4.0` schemas—while keeping creative/family lore separated onto RaggieSoft's consumer domains.
* **Coherent Career Arc:** Software development internship (`Dominion Enterprises`) → higher-ed source-level PLE & Canvas LMS web accessibility engineering (`ODU Online`) → public-facing municipal `Clerk-Cashier` role (`City of Virginia Beach`) while completing A.S. in IT at `TCC` → continuous independent full-stack, B2B procurement UX, accessibility IDE, compiler, and multi-runtime dogfooding development (`Stardust Engine CMS`, 21 web apps, `RaggieSoft Studio`, `Runebreaker` `.NET 11` + `/MD` C++20 `.MSM` + `msi.dll` Install-on-Demand, `C++20`, `.NET 11` & `SwiftUI`) → W-2 Full-Stack Web Developer / Web Accessibility / Software Engineer roles (Direct Hire or W-2 Government/Enterprise Contractor).
* **Go-To Behavioral Interview Story (*"Tell me about a time you improved an existing process"*):**
  * **Problem:** ActiveNet holds all recreation center reservation data, yet its dense interface isn't an efficient quick reference when Front Desk staff are simultaneously helping walk-up patrons, answering phones, and checking members in.
  * **Action:** Extracted weekend room-rental records from ActiveNet, verified and transformed the schedule records, and organized them with consistent tabular hierarchy into a standardized, concise Microsoft Word reference sheet—while also serving as an approachable technical resource for coworkers on ActiveNet and Microsoft Office.
  * **Result:** Front Desk staff have an immediate at-a-glance physical/digital reference for weekend facility rentals without digging through raw ActiveNet screens mid-rush.

---

## 1. Calendly — Senior Full Stack Engineer (Website Development)
* **Company:** Calendly (Commercial SaaS)
* **Applied Date:** October 12, 2026
* **Location:** Remote (Tier 3: Norfolk, VA)
* **Target Compensation:** $187,000 – $226,600 USD (Base) + Equity & Benefits
* **Resume Used:** `mragsdale-resume-calendly.pdf`
* **Cover Letter Used:** `calendly-full-stack.pdf`
* **Status:** No response / No interview callback (as of November 18, 2026)

### Elevator Pitch & Talking Points:
* **The Headless CMS Angle:** The posting listed headless CMS experience (like Payload) as a "Nice to Have." Talk about how you didn't just use one—you architected and open-sourced **Stardust Engine CMS**, a zero-database, JSON-driven headless backend powering 9 production domains via Cloudflare edge routing.
* **Core Web Vitals & AEO:** Emphasize that your architecture optimizes for sub-second LCP, strict WCAG 2.1 AA accessibility, and structured JSON content that natively supports Answer Engine Optimization (AEO) for AI assistants.
* **Collaboration with Marketing:** You understand that public web experiences must empower marketing/content teams to ship fast without sacrificing architectural integrity or accessibility.

### Key Job Description Excerpts:
* **Role Summary:** Build performant, accessible web experiences for public marketing site and Help Center used by millions. Own projects end to end.
* **Core Responsibilities:**
  * Build scalable frontend architecture, reusable components, and content models.
  * Integrate web applications with CMS, analytics, experimentation platforms, and APIs.
  * Apply technical SEO and Answer Engine Optimization (AEO) best practices.
  * Monitor and improve Core Web Vitals, site performance, and accessibility.
* **Key Requirements:**
  * 7+ years professional software development experience.
  * Modern JavaScript/TypeScript, HTML, CSS, component architecture.
  * Nice-to-have: Modern headless CMS (Payload), static/server-rendered architectures, structured content for AI.

---

## 2. Seeq — Frontend System Engineering (Design Systems)
* **Company:** Seeq (Industrial Analytics / Enterprise SaaS)
* **Applied Date:** October 12, 2026
* **Location:** Remote-First (U.S.)
* **Target Compensation:** $155,000 – $187,500 USD + Equity + Unlimited PTO
* **Resume Used:** `mragsdale-resume-seeq.pdf`
* **Cover Letter Used:** `seeq-frontend-system.pdf`
* **Status:** No response / No interview callback (as of November 18, 2026)

### Elevator Pitch & Talking Points:
* **Workflows Over Pixels:** Connect with their core philosophy that "interface work starts with understanding how people actually work." Reference your Front Desk experience at Virginia Beach Parks & Rec transforming dense ActiveNet reservation records into an accessible, at-a-glance Microsoft Word weekend reference for coworkers, alongside your Stardust Engine CMS component architecture.
* **Tailwind CSS & Component Architecture:** Mention that you are currently architecting a composable UI component library using **Tailwind CSS** for an upcoming media distribution platform.
* **Accessibility as a First-Class Citizen:** Explain your work at ODU Online remediating complex web interfaces for screen readers (NVDA/JAWS) and keyboard navigation. Emphasize that accessible components must be ergonomic for developers to adopt.

### Key Job Description Excerpts:
* **Role Summary:** Frontend system engineering role focused on evolving Seeq's design system and reusable application patterns for data-dense enterprise workflows.
* **Core Responsibilities:**
  * Shape foundational UI primitives, higher-order blocks, and page-level templates.
  * Ensure component systems deliver excellent developer experience (DX) in an AI-assisted world.
  * Leverage open-source foundations (e.g. shadcn/ui, Tailwind CSS) with taste and judgment.
  * Define and document component APIs, responsiveness, and usability.
* **Key Requirements:**
  * 10+ years professional software development experience.
  * Experience building or evolving component libraries, pattern libraries, or design systems.
  * Expert in JavaScript/TypeScript, React concepts, Tailwind CSS, and HTML primitives.
  * Deep commitment to accessibility (keyboard navigation, screen reader support, reduced motion).

---

## 3. NuAxis Innovations — Mid-Level QA/508 Tester
* **Company:** NuAxis Innovations (Federal IT Contractor)
* **Applied Date:** October 12, 2026
* **Location:** Remote (U.S.)
* **Platform:** Taleo
* **Resume Used:** `mragsdale-resume-nuaxis.pdf`
* **Cover Letter Used:** `nuaxis-qa-tester.pdf`
* **Status:** No response / No interview callback (as of November 18, 2026)

### Elevator Pitch & Talking Points:
* **Manual Testing vs. Automated Scanners:** You know firsthand from ODU that automated tools like Deque axe and WAVE only catch ~30% of WCAG violations. Emphasize your experience with screen readers (NVDA, JAWS), manual keyboard trap verification, and semantic HTML5 source audits (`note: going forward, avoid pure QA/Trusted-Tester postings that risk turning into back-office PDF tagging seats`).
* **Developer Mindset in QA:** Because you have a full-stack engineering background, when you find a defect, you can tell the development team *why* the DOM/ARIA state failed and provide exact remediation code.
* **Federal Vetting Readiness:** Passed federal suitability adjudication previously (`Prior Federal Public Trust (6C) Adjudication`), demonstrating a clean record ready for federal background vetting.

### Key Job Description Excerpts:
* **Role Summary:** Conduct functional and Section 508 accessibility testing, WCAG conformance reviews, and defect tracking across federal enterprise platforms.
* **Core Responsibilities:**
  * Perform Section 508 testing using DHS Trusted Tester process and automated scanners.
  * Validate remediation using assistive technologies (NVDA, JAWS).
  * Log, track, and verify defects in Jira; support regression cycles.
* **Technical Environment:** ANDI, axe DevTools, WAVE, Colour Contrast Analyser, JAWS, NVDA, Selenium/Cypress, Postman, Jira.
* **Requirements:** 3–5 years testing experience (2+ years accessibility testing); obtain DHS Trusted Tester within 90 days.

---

## 4. Blackberg Group — Front-End Developer (VA Contract)
* **Company:** Blackberg Group (Veterans Affairs Contractor)
* **Applied Date:** October 12, 2026
* **Location:** Remote (U.S.)
* **Contract/Client:** Department of Veterans Affairs (VA)
* **Resume Used:** `Michael-Ragsdale-Blackberg-Group.pdf`
* **Status:** No response / No interview callback (as of November 18, 2026)

### Elevator Pitch & Talking Points:
* **Public Service & Government Experience:** Highlight your proven track record with the City of Virginia Beach and Old Dominion University building Section 508-compliant, accessible web experiences.
* **Modern Vanilla JS & Mobile-First Design:** You build clean, responsive, mobile-first web interfaces with native JavaScript and modern CSS/SCSS, avoiding unnecessary framework bloat for government portals.
* **Brand Identity & Standards:** Experienced in adhering to strict enterprise and institutional design systems (USWDS principles).

### Key Job Description Excerpts:
* **Role Summary:** Design and develop interactive, mobile-first websites for the Department of Veterans Affairs (VA).
* **Core Responsibilities:**
  * Create low-fidelity and high-fidelity designs for user testing and development.
  * Ensure brand identity, typography, photography, color, and graphics are maintained.
  * Maintain web design guidelines, standards, and best practices.
  * Actively participate in Agile Scrum ceremonies and client workshops.
* **Key Requirements:**
  * Proven frontend development experience with responsive, mobile-first design.
  * Strong collaboration and communication skills.
  * Strict adherence to accessibility and government web standards.

---

## 5. Christopher Newport University (CNU)
* **Organization:** Christopher Newport University (Commonwealth of Virginia Higher Education)
* **Location:** Newport News, VA
* **Pathway:** Commonwealth of Virginia **Alternative Hiring Process (AHP)**
* **Status:** Interviewed (mandatory AHP interview granted) — No post-interview follow-up or decision notice received (as of November 18, 2026)

---

## 6. City of Virginia Beach — Administrative Assistant (`JR-01652`, Budget & Legislative Affairs)
* **Organization:** City of Virginia Beach — Department of Budget and Management Services (Legislative Affairs & Budget Management)
* **Requisition ID:** `JR-01652` (Internal Workday Jobs Hub)
* **Applied Date:** December 7, 2026 (Submitted at 2:04 PM EST ahead of closing deadline)
* **Location:** Municipal Center Building 1, Virginia Beach, VA
* **Pay Grade:** `G17` ($38,792.00 – $60,465.60 annual range; non-exempt / overtime-eligible)
* **Dedicated Packet Folder:** `~/Developer/_resume/virginia-beach-jr01652/` (`job-description.md` + `interview-prep.md`)
* **Resume Used:** `~/Developer/_resume/virginia-beach-jr01652/mragsdale-resume-vb-budget-admin-jr01652-portal.pdf` (`2/2` pages verified)
* **Cover Letter Used:** `~/Developer/_resume/virginia-beach-jr01652/vb-budget-admin-jr01652-cover-letter.pdf` (`1/1` page verified)
* **Status:** **Position Cancelled by City (December 2026 — Zero Hires)** after submission via Internal Workday (`Dec 7, 2026`); pivoted immediately to Full-Time Clerk-Cashier (`JR-01892`)

### Elevator Pitch & Interview Talking Points:
* **Why Transition Internally to Municipal Center Building 1:** You have served the City dependably in Parks & Recreation since May 2023—handling municipal payments, daily reconciliations, and ActiveNet recordkeeping—and want to grow your career inside the City of Virginia Beach in a Monday–Friday administrative office environment where meticulous recordkeeping, Microsoft 365 fluency, and deadline tracking shine.
* **Direct Proof for Legislative Affairs (Minutes, Agenda Packets & Action Items):** Point directly to your elected, paid role as **Director of Administration** for Old Dominion University's Residence Hall Association (`Sep 2015 – May 2017`), where you recorded formal meeting notes, drafted parliamentary minutes, compiled agenda packets and policy resolutions, built PowerPoint slide decks, and maintained shared electronic filing repositories—paired with nearly 3 years at **ODU Online** tracking deliverables across multiple staff and academic departments.
* **Direct Proof for Budget Management (Financial Accuracy & Structured Word/Excel Packets):** Connect your current City of Virginia Beach daily financial reconciliations and ActiveNet-to-Microsoft-Word weekend schedule packets with your back-office experience at ODU Monarch Dining as a **Data Entry Clerk** (`Aug – Dec 2019`) entering daily post-cost expenditure figures with high numeric accuracy.

### Key Job Description Excerpts (`JR-01652`):
* **Reporting & Scope:** Reports directly to the Legislative Affairs Liaison administrator, providing administrative support to both Legislative Affairs and Budget Management staff under tight deadlines.
* **Core Responsibilities:**
  * Manage calendars, schedule meetings, and coordinate travel/conference logistics for multiple team members.
  * Prepare correspondence, memoranda, reports, agenda packets, PowerPoint presentations, and official meeting summaries/minutes.
  * Track legislative meetings, committee agendas, deadlines, and action items.
  * Process and track expense reports, invoices, purchase requests, and financial documents; maintain electronic and paper filing systems.
* **Qualifications:**
  * Minimum: High school/GED + 3 years related office/clerical experience (you bring 7.5+ combined municipal and university office/clerical/administrative years); passing score on a typing test may be required.
  * Preferred: Professional office administrative support; expense reports, invoices, or budget support; meeting minutes and action-item tracking; strong Microsoft Office (Outlook, Word, Excel, PowerPoint, Teams).



---

## 7. City of Virginia Beach — Full-Time Clerk-Cashier (`JR-01892`, Bayside Recreation Center)
* **Organization:** City of Virginia Beach — Department of Parks & Recreation (`PAR-Member Services`)
* **Workday Classification & Requisition ID:** `Cashier/Customer Care Representative – Clerk Cashier` — `JR-01892` (Internal Workday Jobs Hub — Full-Time `40 hrs/wk`, `Alpha I`; **distinct from Bow Creek regular Part-Time posting**)
* **Applied Date:** December 21, 2026 (Submitted at 4:16 PM EST ahead of closing deadline)
* **Location:** Bayside Recreation Center (`PAR Bayside Rec Ctr`, 4500 First Court Road, Virginia Beach, VA)
* **Pay Grade:** `G15` ($33,529.60 – $52,208.00 Full-Time annual range across `2,080` hrs; non-exempt / overtime-eligible)
* **Dedicated Packet Folder:** `~/Developer/_resume/virginia-beach-jr01892/` (`job-description.md` + `interview-prep.md`)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/virginia-beach-jr01892/mragsdale-resume-vb-clerk-cashier-jr01892-portal.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/virginia-beach-jr01892/vb-clerk-cashier-jr01892-cover-letter.pdf`
* **Status:** Submitted via City of Virginia Beach Internal Workday (`Application Status: Application Received` — Dec 21, 2026 at 4:16 PM EST; zero pending tasks; panel interviews expected January 2027)

### Elevator Pitch & "Fresh Off the Street" Panel Strategy:
* **Zero-Spoiler Generic Packet + Full Self-Contained Answers:** Keep the written packet generically addressed to the Parks & Recreation Hiring Panel (`JR-01892`) and anchored strictly on Kempsville Recreation Center (`May 2023 – Present`) with zero personal name-dropping. In the civil-service panel interview, spell out every step of the workflow out loud (even if a familiar supervisor sits on the panel) and note float coverage across five additional City recreation centers.
* **All-In on Elevated ActiveNet Mastery:** Highlight elevated ActiveNet POS, refund, and Over/Under reconciliation rights (beyond `ActiveNet/Basic`), self-service Scan Station kiosk authentication, `Pay On Account` contracted room-rental payments, class/Aquatics transfers, policy-tiered refunds (`>7 days` / `<7 days 50%` / post-start rules), official residency & minor guardian verification, Virginia Beach Foster Care & Location Code `810` Notice of Action `50%` assistance memberships, and 3-part account suspensions (Customer Notes + Membership + Transactions).
* **Down-to-the-Penny Cash Custody & Bank-Run Readiness:** Detail opening/closing safe money-bag counts and logbook sign-offs, dual-cashier closing audits (*Receipt*, *Overall Receipt*, and *POS Sales Reports*), dual-initialed Bank of America deposit slips and numbered sealed deposit bags, immediate pre-`11:59 PM` Office Supervisor / Account Clerk II / Department of Finance Over/Under escalation, and valid Virginia Driver's License + reliable vehicle for scheduled off-site bank deposit runs.

---

## 8. Atlantic Coast Hauling LLC — Administrative & Finance Assistant
* **Organization:** Atlantic Coast Hauling LLC (Intermodal Trucking & Transloading — Ports of Virginia)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com`) + Direct HR Inbox (`hr@atlantichauling.com`)
* **Applied Date:** December 24, 2026 (Submitted at 5:23 PM EST)
* **Location:** 3599 Progress Avenue, Unit 6, Portsmouth, VA 23703 (West Norfolk / VIG corridor — toll-free via I-64 High Rise Bridge -> I-664 N -> VA-164 E)
* **Compensation & Schedule:** `$16.00 – $26.00 / hr` (Full-Time `40 hrs/wk`, Health, Dental & Vision Insurance; target `$21.00 – $25.00 / hr`)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/atlantic-coast-hauling/mragsdale-cover-letter-atlantic-coast-hauling.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026`); automated welcome message received in Indeed Messages inviting optional transferable-skills note (`hr@atlantichauling.com`)

### Elevator Pitch & Interview Talking Points:
* **Why Transition to Full-Time Back-Office Terminal Operations:** Moving from a part-time municipal schedule (`May 2023 – Present`) into a full-time 40-hour Monday–Friday back-office accounting and administrative operations role aligned with long-term business and Information Technology studies (TCC A.S. in IT, expected Dec 2027).
* **Accounts Receivable, Supporting Tickets & Reconciliations:** Connect `3.5+` years of daily zero-variance municipal receipt/tender auditing, contracted account balance collection, and dual-verified Bank of America commercial deposit preparation—plus dedicated back-office cost-accounting data entry at Old Dominion University (`Monarch Dining`)—directly to matching freight bills, bills of lading, and transloading tickets against customer invoices and AR status summaries.
* **Time/Attendance Tracking, Excel & Permit/Compliance Filing:** Highlight daily fluency in Microsoft Excel, Outlook, and Word tracking multi-staff schedules, compiling standardized operational reports, and maintaining organized digital and physical compliance files, backed by `117` ODU undergraduate credits in Leadership & Information Systems and a Certificate in Business & Information Technology.

---

## 9. Oddball — Full Stack Engineer (CMS Team)
* **Organization:** Oddball (`oddball.io` — Federal Digital Services / Centers for Medicare & Medicaid Services)
* **Channel:** Direct Employer Application (LinkedIn Job Alert -> Oddball Careers)
* **Applied Date:** December 24, 2026
* **Location:** Fully Remote (United States) • Corporate HQ: 1775 Tysons Blvd, 5th Floor, McLean, VA 22102
* **Compensation & Schedule:** `$100,000 – $135,000 / yr` (Full-Time, Salaried, 401(k) match, Annual Stipend)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-web-accessibility/mragsdale-resume-web-accessibility.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-web-accessibility/tailored/oddball/mragsdale-cover-letter-oddball-cms-fullstack.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted (`Dec 24, 2026` — high-upside remote engineering reach shot; answered conferred-degree dropdown honestly as `High School` while `117` ODU credits and TCC A.S. in IT remain in progress)

### Elevator Pitch & Interview Talking Points:
* **React + TypeScript + Real Federal Section 508 / WCAG Depth:** Lead with `3` years of institutional WCAG 2.1 AA and Revised Section 508 source-code remediation at Old Dominion University (`ODU Online`) verified manually in JAWS, NVDA, VoiceOver, and Deque axe—paired with production React 19 + TypeScript engineering (`lore.raggiesoft.com` 60 FPS dual-layer HTML5 `<canvas>` + synchronized WAI-ARIA DOM tree) and structured VPAT 2.5 / SARIF 2.1.0 tooling.
* **Honest Go & GraphQL Ramp-Up Strategy:** Be upfront that commercial backend delivery to date has been in PHP 8.5, TypeScript/Node.js, C# / .NET, and Win32 C++20 with REST/JSON APIs and SQL, emphasizing how strong static-typing and systems fundamentals make picking up Go services and Apollo GraphQL contracts straightforward.
* **Federal Suitability Readiness:** Highlight U.S. Citizenship and `Prior Federal Public Trust (6C) Adjudication` (never characterizing it as active or linking it to omitted 2022 contractor history).

---

## 10. Kotarides Property Management — Apartment Maintenance Administrative Assistant
* **Organization:** Kotarides Property Management / Kotarides Companies (Corporate Maintenance Services Division)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com`)
* **Applied Date:** December 24, 2026
* **Location:** 1128 Independence Blvd., Virginia Beach, VA 23455 (Private Corporate Office — 10-minute surface-street drive to TCC Virginia Beach Campus)
* **Compensation & Schedule:** `$23.00 / hr` (`$47,840 / yr` Full-Time, `7:00 AM – 4:00 PM` Monday–Friday; 401(k) with match, Health, Dental, FSA, Life, PTO)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/kotarides-property-management/mragsdale-cover-letter-kotarides-maintenance-admin.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026` — kept commercial property-management years honestly at `0` while highlighting facility CRM scheduling and ODU Residence Hall Association housing governance in the cover letter)

### Elevator Pitch & Interview Talking Points:
* **Invoice, Packing-Slip & Purchase-Order Reconciliation for Accounting:** Connect `3.5+` years of daily zero-variance municipal receipt/tender auditing and Bank of America commercial deposit closeouts—plus dedicated back-office cost-accounting and inventory database entry at Old Dominion University—directly to matching vendor invoices, packing slips, and purchase orders for Kotarides' Accounting Department.
* **CRM Scheduling, Work-Order Auditing & Multi-Site Coordination:** Highlight daily ActiveNet CRM schedule maintenance, pre-execution setup auditing across multi-zone facilities, vendor/inventory Excel tracking, and `2` years serving as elected, paid **Director of Administration** for Old Dominion University's Residence Hall Association.
* **Ideal Long-Term Schedule Fit (`7:00 AM – 4:00 PM` M–F):** Emphasize dependable early-morning punctuality (`7:00 AM` start ready) and zero conflict with evening Information Technology coursework.

---

## 11. Top Guard Security — HR - AR Collections/Payroll Assistant
* **Organization:** Top Guard Security (Corporate Headquarters — Accounts Receivable & Payroll)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com` — resume + detailed questionnaire; no cover-letter upload slot on listing)
* **Applied Date:** December 24, 2026
* **Location:** 7400 Granby St, Suite G, Norfolk, VA 23505
* **Compensation & Schedule:** `$20.00 – $22.00 / hr` (Full-Time, `8:00 AM – 5:00 PM` Monday–Friday with 1-hr unpaid lunch; requested `$22.00 / hr` and noted Tuesday `4:30 PM` departure / 30-min lunch option for `5:30 PM` college class)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Prepared Cover Letter (Local Reference Copy):** `~/Developer/_resume/external-admin-records/tailored/top-guard-security/mragsdale-cover-letter-top-guard-ar-payroll.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026` — deferred professional reference contact details to the interview stage per questionnaire instructions)

### Elevator Pitch & Interview Talking Points:
* **AR Billing, Reconciliations & Financial Calculations:** Connect `3.5+` years of zero-variance daily municipal receipt/tender auditing, contracted account balance verification, and dual-verified Bank of America commercial deposits—plus ODU back-office cost-accounting database entry—directly to supporting the AR Manager with commercial invoicing and billing reconciliations.
* **Payroll/Benefits Data Accuracy & Strict Confidentiality:** Highlight experience verifying official eligibility/benefit documents, tracking multi-staff schedules, and maintaining confidential records across Excel, Word, and Outlook.
* **Offer-Stage Checkpoints:** Confirm `$22.00 / hr` rate, Tuesday `8:00 AM – 4:30 PM` (30-min lunch) class-night schedule, and clarify whether corporate HQ accounting staff are exempt from field-officer DCJS classes (or complete them paid on the clock).

---

## 12. Proximity Management & Staffing Services, LLC — Sales Support Associate
* **Organization:** Proximity Management & Staffing Services, LLC (Corporate MSO for Multi-State Specialty Infusion Pharmacy)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com`)
* **Applied Date:** December 24, 2026
* **Location:** Virginia Beach, VA 23456 (Hybrid — Landstown / Princess Anne corridor, ~5 minutes from TCC Virginia Beach Campus)
* **Compensation & Schedule:** Full-Time (`40 hrs/wk`, Hybrid; 401(k) with match, Health, Dental, Vision, PTO — target `$22.00 – $25.00 / hr` / `$45,000 – $52,000 / yr` on initial phone screen)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/proximity-management/mragsdale-cover-letter-proximity-sales-ops.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026`)

### Elevator Pitch & Interview Talking Points:
* **Back-Office Sales Operations, Excel Dashboards & Expense Reconciliation:** Connect `3.5+` years of daily zero-variance financial auditing and ActiveNet CRM administration—plus `3` years at Old Dominion University (`ODU Online`) managing multi-department Excel/CSV performance trackers across hundreds of deadlines—directly to building referral-volume dashboards, tracking performance metrics, and reconciling multi-state sales expenses/budgets.
* **Rare Website & CMS Bonus Skillset:** Highlight that unlike typical administrative candidates, you bring hands-on HTML5, CSS, CMS publishing, and digital analytics engineering experience to update their website and digital channels cleanly in-house.
* **Phone-Screen Checkpoints:** Confirm base hourly/annual compensation early (`$45k–$52k` target), emphasize confidential government/Medicaid eligibility auditing experience for fast clinical/EMR workflow ramp-up, and evaluate day-to-day team culture.

---

## 13. Steward Partners Global Advisory LLC — Client Administrative Manager
* **Organization:** Steward Partners Global Advisory LLC (Employee-Owned Private Wealth Management)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com`)
* **Applied Date:** December 24, 2026
* **Location:** 1214 Progressive Drive, Suite 200, Chesapeake, VA 23320 (Greenbrier Corporate Office Park — In-Person, Full-Time)
* **Compensation & Schedule:** Full-Time (`40 hrs/wk`; 401(k), HSA/FSA, Health, Dental, Vision, Life, PTO — target `$48,000 – $55,000 / yr` on initial screen)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/steward-partners-global-advisory/mragsdale-cover-letter-steward-partners-cam.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026`)

### Elevator Pitch & Interview Talking Points:
* **White-Glove Account Onboarding, KYC Documentation & Excel Briefings:** Connect `3.5+` years of auditing official identity, residency, and financial-eligibility paperwork and reconciling daily financial reports down to the penny—plus `4+` years of university governance, minutes, and compliance logs at Old Dominion University—to preparing error-free client onboarding packets and Financial Advisor Excel reports.
* **Rapid Systems Mastery & Colleague Training:** Highlight the exact trait called out in their posting—quickly mastering enterprise CRM/custodian software and coaching colleagues side-by-side—backed by website/digital publishing fluency for branch marketing support.

---

## 14. BECO Asset Management — Accounts Payable Specialist
* **Organization:** BECO Asset Management (Corporate Headquarters — Multifamily & Commercial Real Estate Accounting)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com` — resume + AP questionnaire; no cover-letter upload slot on listing)
* **Applied Date:** December 24, 2026
* **Location:** 609 Independence Parkway, Suite 200, Chesapeake, VA 23320 (Greenbrier — ~20 min commute; bypass Battlefield/Volvo via Greenbrier Pkwy -> Eden Way N -> Independence Pkwy)
* **Compensation & Schedule:** `$50,000 – $55,000 / yr` (`$24.04 – $26.44 / hr`, Full-Time In-Person; Tuition Reimbursement, 401(k) match, Health, Dental, Vision, Disability, PTO)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Prepared Cover Letter (Local Reference / Interview Copy):** `~/Developer/_resume/external-admin-records/tailored/beco-asset-management/mragsdale-cover-letter-beco-accounts-payable.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026` — answered dedicated AP tenure honestly as `Less than 1 year` while highlighting payment discrepancy investigation and recurring payment processing)

### Elevator Pitch & Interview Talking Points:
* **Discrepancy Ownership, Bank Reconciliations & Multi-Unit Controls:** Lead directly with what BECO's job description calls *"What Sets You Apart"*—taking ownership to spot inconsistencies, reconciling daily financial reports and dual-verified Bank of America commercial deposits down to the penny under elevated permissions, and entering daily post-cost expenditure figures across multiple campus cost centers at Old Dominion University.
* **Process-Improvement & Excel Automation Mindset:** Highlight building deterministic spreadsheet trackers and developing an automated C# / .NET compliance audit utility at ODU that eliminated manual review bottlenecks.

---

## 15. Dollar Tree, Inc. (Corporate Support Center) — Lease Accounting Associate (`R-374320`)
* **Organization:** Dollar Tree, Inc. — Corporate Support Center (Lease Accounting Department)
* **Requisition ID & Channel:** `R-374320` — Direct Official Dollar Tree Workday (`dollartree.wd5.myworkdayjobs.com` under `hello@michaelpragsdale.com`)
* **Applied Date:** December 24, 2026 (~7:59 PM EST)
* **Location:** 500 Volvo Parkway, Chesapeake, VA 23320 (Greenbrier Corporate Tower — In-Person, Full-Time)
* **Compensation & Schedule:** `$46,000 – $53,000 / yr` (`~$22.00 – $25.50 / hr`, Full-Time; 401(k) with match, Health, Dental, Vision, Parental Leave, PTO)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/dollar-tree-corporate/mragsdale-cover-letter-dollar-tree-lease-accounting.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Official Dollar Tree Workday (`Dec 24, 2026` — `You have no more tasks`; entered `High School` in Workday's dateless Education dropdown for strict background-check accuracy while active TCC A.S. and `117` ODU credits appear on the uploaded PDF resume)

### Elevator Pitch & Interview Talking Points:
* **Desktop Audits, Contract Terms & Recurring Payment Accuracy:** Connect `3.5+` years of verifying contracted facility-rental balances, enforcing tiered policy rules, reconciling daily financial reports down to the penny under role-based elevated permissions, and preparing dual-verified Bank of America commercial deposits—paired with dedicated daily post-cost expenditure entry at Old Dominion University—directly to auditing store lease agreements, CAM reconciliations, and recurring occupancy schedules.
* **High-Volume Portfolio Organization & Excel Precision:** Highlight managing `1,500–2,000` daily operational records/transactions calmly and tracking hundreds of strict multi-department deadlines in Microsoft Excel/CSV at ODU Online.

---

## 16. Big Charlie's Truck Plaza (& Affiliated Hilton Garden Inn Hospitality Group) — Office Administrator / Bookkeeper
* **Organization:** Big Charlie's Truck Plaza, Inc. & Affiliated Chesapeake/Greenbrier Hotel Operations (Shared Back-Office Accounting & HR)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com`)
* **Applied Date:** December 24, 2026 (~8:27 PM EST)
* **Location:** 5792 Northampton Boulevard, Virginia Beach, VA 23455 (~15 min commute; 1x/week GSA-reimbursed invoice pickup at affiliated Greenbrier hotel via surface-street US-13 S / Military Hwy -> Greenbrier Pkwy -> Jarman Rd -> Crossways Blvd)
* **Compensation & Schedule:** `$22.00 – $25.00 / hr` (`Monday – Friday, 8:00 AM – 4:00 PM`; 401(k) match, Health, Dental, Vision, PTO, GSA Mileage — confirm full `35–40` weekly hours on phone screen)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (`1/1` Page Verified):** `~/Developer/_resume/external-admin-records/tailored/big-charlies-truck-plaza/mragsdale-cover-letter-big-charlies-office-admin.pdf` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026`)

### Elevator Pitch & Interview Talking Points:
* **Multi-Site Invoice Reconciliation, Commercial Deposits & Records Governance:** Connect `3.5+` years of daily zero-variance payment/receipt reconciliations and sealed Bank of America commercial deposits—plus ODU back-office cost-accounting database entry and `7+` combined years of municipal/university recordkeeping—directly to reconciling hotel vendor statements, permits/licenses, and mail/email correspondence.
* **Phone-Screen Checkpoints:** Confirm full weekly hours (`8:00 AM – 4:00 PM` M–F = `37.5–40` hrs/wk despite the Indeed `Part-time` tag) and highlight valid Virginia Driver's License + reliable vehicle for the weekly Greenbrier invoice pickup.

---

## 17. Vortex Companies, LLC — Billing & Collections Analyst
* **Organization:** Vortex Companies, LLC (Coastal Region / Tri-State Utilities — Water & Trenchless Infrastructure Services)
* **Channel:** Indeed Apply (`hello@michaelpragsdale.com` — Resume PDF + Plain-Text Cover Letter + Questionnaire)
* **Applied Date:** December 24, 2026 (~8:44 PM EST)
* **Location:** 2111 Smith Avenue, Chesapeake, VA 23320 (North Greenbrier corridor off S. Military Hwy & Greenbrier Pkwy)
* **Compensation & Schedule:** `$62,000 – $70,000 / yr` (`~$29.81 – $33.65 / hr`, Full-Time; requested `$62,000 – $65,000 / yr`; Health, Dental, Vision, 401(k), Income Protection, PTO)
* **Resume Used (`2/2` Pages Verified):** `~/Developer/_resume/external-admin-records/mragsdale-resume-admin-operations.pdf`
* **Cover Letter Used (Plain-Text `2,616 / 4,000` chars + `1/1` Page PDF Archive):** `~/Developer/_resume/external-admin-records/tailored/vortex-companies/mragsdale-cover-letter-vortex-billing-analyst.txt` (`job-details.md` archived in folder)
* **Status:** Submitted via Indeed (`Dec 24, 2026`)

### Elevator Pitch & Interview Talking Points:
* **Deliverable Tracking Across Project Leads & Contract Milestones:** Connect `3` years at Old Dominion University (`ODU Online`) coordinating directly with project leads across multiple departments to track hundreds of required deliverables and missing documentation in Microsoft Excel/CSV ahead of strict cutoffs—directly mirroring how Vortex's Billing & Collections Analyst coordinates inspection reports, certified payroll, and lien waivers with Project Managers before submitting payment applications.
* **Contracted Account Balances, Reconciliations & ERP/CRM Accuracy:** Highlight `3.5+` years verifying contracted agreements, tracking outstanding account balances, reconciling daily financial reports down to the penny under elevated permissions, and preparing dual-verified Bank of America commercial deposits—paired with centralized cost-accounting database entry at ODU.
* **Process-Improvement Bonus:** Emphasize strong ERP/portal fluency and process-automation initiative (including building deterministic compliance-audit tooling at ODU) to help Treasury Operations streamline billing and AR aging visibility.
