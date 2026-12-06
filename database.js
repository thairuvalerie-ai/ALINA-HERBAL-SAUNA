(function () {
  const config = window.ALINA_SUPABASE_CONFIG || {};
  const databaseStatus = document.getElementById("database-status");
  const inquiryForm = document.getElementById("inquiry-form");
  const inquiryStatus = document.getElementById("inquiry-status");
  const submitButton = inquiryForm.querySelector('button[type="submit"]');
  const serviceSelect = document.getElementById("inquiry-service");
  const whatsappInquiryLink = document.getElementById("whatsapp-inquiry-link");
  let whatsappPhone = "254183653506";

  function showDatabaseStatus(message) {
    databaseStatus.textContent = message;
  }

  function getDatabaseUrl() {
    if (typeof config.url !== "string" || typeof config.anonKey !== "string" || !config.url.trim() || !config.anonKey.trim()) {
      throw new Error("Supabase URL and anon key are missing.");
    }

    const url = new URL(config.url);
    if (url.protocol !== "https:" || url.username || url.password) {
      throw new Error("Supabase URL must be a public HTTPS project URL.");
    }
    return url.origin;
  }

  async function requestTable(baseUrl, table, query, options) {
    const url = new URL(`/rest/v1/${table}`, baseUrl);
    if (query) {
      url.search = query;
    }
    const response = await fetch(url, {
      ...options,
      headers: {
        apikey: config.anonKey,
        Authorization: `Bearer ${config.anonKey}`,
        ...(options && options.headers)
      }
    });

    if (!response.ok) {
      throw new Error(`Supabase request for ${table} failed (${response.status}).`);
    }
    const body = await response.text();
    return body ? JSON.parse(body) : null;
  }

  function makeWhatsAppUrl(phone, message) {
    return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
  }

  function makeInquiryMessage(formData) {
    const preferredDate = formData.get("preferredDate");
    return [
      "Hello ALINA, I'd like to make a booking or ask a question.",
      `Name: ${String(formData.get("customerName")).trim()}`,
      `Phone: ${String(formData.get("phone")).trim()}`,
      `Service or question: ${String(formData.get("service"))}`,
      ...(preferredDate ? [`Preferred visit date: ${String(preferredDate)}`] : []),
      `Message: ${String(formData.get("message")).trim()}`
    ].join("\n");
  }

  whatsappInquiryLink.addEventListener("click", (event) => {
    if (!inquiryForm.reportValidity()) {
      event.preventDefault();
      return;
    }

    whatsappInquiryLink.href = makeWhatsAppUrl(whatsappPhone, makeInquiryMessage(new FormData(inquiryForm)));
  });

  function renderServices(services, whatsappPhone) {
    if (!/^\d{8,15}$/.test(whatsappPhone)) {
      throw new Error("The WhatsApp number used for service enquiries is invalid.");
    }

    const lists = {};
    document.querySelectorAll("[data-service-list]").forEach((list) => {
      lists[list.dataset.serviceList] = list;
    });
    Object.values(lists).forEach((list) => list.replaceChildren());

    services.forEach((service) => {
      const list = lists[service.category];
      if (!list) {
        return;
      }

      const row = document.createElement("div");
      row.className = "service-item service-item--database";

      const name = document.createElement("strong");
      name.textContent = service.service_name;
      row.append(name);

      if (service.inquire_only) {
        const link = document.createElement("a");
        link.href = makeWhatsAppUrl(whatsappPhone, `Hello ALINA, please share the price and availability for ${service.service_name}.`);
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.textContent = "Enquire on WhatsApp ↗";
        row.append(link);
      } else {
        const price = document.createElement("span");
        price.textContent = service.price_label;
        row.append(price);
      }
      list.append(row);
    });

    serviceSelect.replaceChildren(new Option("Choose a service", ""));
    serviceSelect.append(new Option("General question", "General question"));
    services.forEach((service) => {
      serviceSelect.append(new Option(service.service_name, service.service_name));
    });
  }

  function renderFaqs(faqs) {
    const list = document.querySelector("[data-faq-list]");
    const items = faqs.map((faq) => {
      const details = document.createElement("details");
      const question = document.createElement("summary");
      const answer = document.createElement("p");
      question.textContent = faq.question;
      answer.textContent = faq.answer;
      details.append(question, answer);
      return details;
    });
    list.replaceChildren(...items);
  }

  function renderBusinessSettings(settings) {
    if (!/^\d{8,15}$/.test(settings.whatsapp_phone)) {
      throw new Error("The WhatsApp number in business_settings is invalid.");
    }

    const mapUrl = new URL(settings.map_url);
    if (mapUrl.protocol !== "https:") {
      throw new Error("The map link in business_settings must use HTTPS.");
    }

    whatsappPhone = settings.whatsapp_phone;
    document.getElementById("business-location").textContent = settings.location;
    document.getElementById("business-map-link").href = mapUrl.href;
    document.getElementById("business-hours").textContent = `${settings.weekday_hours}\n${settings.saturday_hours}`;
    document.getElementById("business-phone").textContent = `WhatsApp: ${settings.phone_display}`;

    document.querySelectorAll('a[href*="wa.me/"]').forEach((link) => {
      const url = new URL(link.href);
      url.pathname = `/${settings.whatsapp_phone}`;
      link.href = url.href;
    });
  }

  async function loadContent(baseUrl) {
    const results = await Promise.allSettled([
      requestTable(baseUrl, "services", "select=category,service_name,price_label,inquire_only&is_active=eq.true&order=display_order.asc"),
      requestTable(baseUrl, "faqs", "select=question,answer&is_active=eq.true&order=display_order.asc"),
      requestTable(baseUrl, "business_settings", "select=location,map_url,weekday_hours,saturday_hours,phone_display,whatsapp_phone&limit=1")
    ]);

    const errors = [];
    if (results[0].status === "fulfilled" && results[0].value.length) {
      try {
        const settingsResult = results[2];
        const phone = settingsResult.status === "fulfilled" && settingsResult.value[0]
          ? settingsResult.value[0].whatsapp_phone
          : "254183653506";
        renderServices(results[0].value, phone);
      } catch (error) {
        console.error("Could not display services from Supabase.", error);
        errors.push("services");
      }
    } else {
      const error = results[0].status === "rejected" ? results[0].reason : new Error("No active services were returned.");
      console.error("Could not load services from Supabase.", error);
      errors.push("services");
    }

    if (results[1].status === "fulfilled" && results[1].value.length) {
      try {
        renderFaqs(results[1].value);
      } catch (error) {
        console.error("Could not display FAQs from Supabase.", error);
        errors.push("FAQs");
      }
    } else {
      const error = results[1].status === "rejected" ? results[1].reason : new Error("No active FAQs were returned.");
      console.error("Could not load FAQs from Supabase.", error);
      errors.push("FAQs");
    }

    if (results[2].status === "fulfilled" && results[2].value[0]) {
      try {
        renderBusinessSettings(results[2].value[0]);
      } catch (error) {
        console.error("Could not display business settings from Supabase.", error);
        errors.push("business details");
      }
    } else {
      const error = results[2].status === "rejected" ? results[2].reason : new Error("No business settings row was returned.");
      console.error("Could not load business settings from Supabase.", error);
      errors.push("business details");
    }

    showDatabaseStatus(errors.length
      ? `Some live ${errors.join(", ")} could not be loaded. The website's saved content is still shown.`
      : "Services, FAQs, and business details are connected to the database.");
  }

  function setDateMinimum() {
    const today = new Date();
    const localDate = [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, "0"),
      String(today.getDate()).padStart(2, "0")
    ].join("-");
    document.getElementById("inquiry-date").min = localDate;
  }

  async function sendInquiry(baseUrl, event) {
    event.preventDefault();
    inquiryStatus.textContent = "";
    if (!inquiryForm.reportValidity()) {
      return;
    }

    const formData = new FormData(inquiryForm);
    const preferredDate = formData.get("preferredDate");
    const inquiry = {
      customer_name: String(formData.get("customerName")).trim(),
      phone: String(formData.get("phone")).trim(),
      service: String(formData.get("service")),
      preferred_date: preferredDate ? String(preferredDate) : null,
      message: String(formData.get("message")).trim()
    };

    submitButton.disabled = true;
    submitButton.textContent = "Sending...";
    try {
      await requestTable(baseUrl, "inquiries", "", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Prefer: "return=minimal"
        },
        body: JSON.stringify(inquiry)
      });
      inquiryForm.reset();
      setDateMinimum();
      inquiryStatus.textContent = "Your request has been sent. ALINA will contact you to confirm the details.";
    } catch (error) {
      console.error("Could not save the inquiry to Supabase.", error);
      inquiryStatus.textContent = "We couldn't send your request right now. Please try again or contact ALINA on WhatsApp.";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Send booking request";
    }
  }

  setDateMinimum();

  let baseUrl;
  try {
    baseUrl = getDatabaseUrl();
  } catch (error) {
    console.error("Supabase is not configured.", error);
    showDatabaseStatus("Database not configured. Add the public Supabase project URL and anon key to supabase-config.js to load live content and accept booking requests.");
    return;
  }

  inquiryForm.addEventListener("submit", (event) => sendInquiry(baseUrl, event));
  submitButton.disabled = false;
  loadContent(baseUrl).catch((error) => {
    console.error("Could not load website content from Supabase.", error);
    showDatabaseStatus("Live content could not be loaded. The website's saved content is still shown.");
  });
})();
