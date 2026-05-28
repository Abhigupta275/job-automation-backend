/**
 * templates/emailTemplate.js
 * -----------------------------------------------------------
 * Builds personalized subject + plain-text body + HTML body
 * by replacing placeholders [HR's Name] and {Company}.
 * -----------------------------------------------------------
 */

/**
 * Builds the email subject line for a given company.
 */
function buildSubject(company) {
  return `Application for Full Stack Developer / Frontend Developer Role at ${company}`;
}

/**
 * Builds the plain-text email body.
 * Replaces [HR's Name] -> recipient's name
 *          {Company}   -> company name
 */
function buildTextBody({ name, company }) {
  return `Dear ${name},

I hope you are doing well.

My name is Abhishek Gupta, and I am reaching out to explore suitable opportunities within your organization for Full Stack Developer / Frontend Developer roles.

I have 3.5+ years of professional experience in developing scalable and high-performance web applications across domains such as e-commerce, EdTech, FinTech, and social media analytics. My expertise includes React.js, Next.js, Node.js, TypeScript, MongoDB, MySQL, Docker, Kafka, GraphQL, and AWS.

Currently, I am working as a Full Stack Developer at Bestpeers Infosystem Pvt. Ltd., where I am involved in developing client-facing applications using Next.js, Node.js, Docker, Kafka, GraphQL, and TailwindCSS. I have also worked on reusable UI component libraries, production support, performance optimization, and scalable frontend architectures.

Previously, I worked with Appwizards Technologies and Bitsquad Software, where I delivered end-to-end web solutions, integrated Stripe Payment Gateway, implemented ElasticSearch-powered search systems, and developed responsive applications using React.js and Node.js.

I am actively looking for new opportunities where I can contribute my technical expertise, problem-solving abilities, and collaborative approach to building impactful products.

I would greatly appreciate it if you could let me know about any relevant openings at ${company} that match my profile. If possible, I would also be grateful for a referral.

Please find my resume attached for your reference. I would be happy to provide any additional information if required.

Thank you for your time and consideration. I look forward to hearing from you.

Warm regards,
Abhishek Gupta
LinkedIn: linkedin.com/in/abhishek-gupta-008274200
Contact: +91-8889797768
Email: abgupta1108@gmail.com`;
}

/**
 * Builds the HTML body. Inline styles only — many email clients
 * (Outlook, Yahoo, Gmail) strip <style> tags or external CSS.
 */
function buildHtmlBody({ name, company }) {
  return `<!DOCTYPE html>
<html>
<head><meta charset="UTF-8"></head>
<body style="font-family: Arial, Helvetica, sans-serif; font-size: 15px; line-height: 1.6; color: #222; margin: 0; padding: 12px 16px; text-align: left;">

  <p>Dear <strong>${escapeHtml(name)}</strong>,</p>

  <p>I hope you are doing well.</p>

  <p>My name is <strong>Abhishek Gupta</strong>, and I am reaching out to explore suitable opportunities within your organization for <strong>Full Stack Developer / Frontend Developer</strong> roles.</p>

  <p>I have <strong>3.5+ years</strong> of professional experience in developing scalable and high-performance web applications across domains such as <em>e-commerce, EdTech, FinTech, and social media analytics</em>. My expertise includes <strong>React.js, Next.js, Node.js, TypeScript, MongoDB, MySQL, Docker, Kafka, GraphQL, and AWS</strong>.</p>

  <p>Currently, I am working as a <strong>Full Stack Developer at Bestpeers Infosystem Pvt. Ltd.</strong>, where I am involved in developing client-facing applications using Next.js, Node.js, Docker, Kafka, GraphQL, and TailwindCSS. I have also worked on reusable UI component libraries, production support, performance optimization, and scalable frontend architectures.</p>

  <p>Previously, I worked with <strong>Appwizards Technologies</strong> and <strong>Bitsquad Software</strong>, where I delivered end-to-end web solutions, integrated Stripe Payment Gateway, implemented ElasticSearch-powered search systems, and developed responsive applications using React.js and Node.js.</p>

  <p>I am actively looking for new opportunities where I can contribute my technical expertise, problem-solving abilities, and collaborative approach to building impactful products.</p>

  <p>I would greatly appreciate it if you could let me know about any relevant openings at <strong>${escapeHtml(company)}</strong> that match my profile. If possible, I would also be grateful for a referral.</p>

  <p>Please find my resume attached for your reference. I would be happy to provide any additional information if required.</p>

  <p>Thank you for your time and consideration. I look forward to hearing from you.</p>

  <p style="margin-top: 28px;">
    Warm regards,<br>
    <strong>Abhishek Gupta</strong><br>
    <a href="https://www.linkedin.com/in/abhishek-gupta-008274200" style="color:#0a66c2; text-decoration:none;">LinkedIn</a> &nbsp;|&nbsp;
    <a href="tel:+918889797768" style="color:#222; text-decoration:none;">+91-8889797768</a> &nbsp;|&nbsp;
    <a href="mailto:abgupta1108@gmail.com" style="color:#222; text-decoration:none;">abgupta1108@gmail.com</a>
  </p>

</body>
</html>`;
}

/**
 * Escape HTML to prevent injection if name/company contains < > & " '
 */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

/**
 * Convenience: builds the entire mail content object.
 */
function buildEmail({ name, company }) {
  return {
    subject: buildSubject(company),
    text: buildTextBody({ name, company }),
    html: buildHtmlBody({ name, company }),
  };
}

module.exports = { buildSubject, buildTextBody, buildHtmlBody, buildEmail };