const form = document.querySelector("#message");
form.onsubmit = async (e) => {
  e.preventDefault();
  const result = form.querySelector("output"),
    button = form.querySelector("button");
  button.disabled = true;
  result.classList.remove("delivered");
  result.textContent = "Sending…";
  try {
    const res = await fetch("/api/contact", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
    });
    const record = await res.json();
    if (!res.ok || !record.ok) {
      result.textContent = record.error || "Please try again.";
      return;
    }
    form.reset();
    result.classList.add("delivered");
    result.textContent = "Your message was delivered to my inbox.";
  } catch {
    result.textContent = "Unable to send. Please try again or use LinkedIn.";
  } finally {
    button.disabled = false;
  }
};
