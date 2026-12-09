const newsletterDialog = document.querySelector("#newsletter-modal");
const newsletterClose = newsletterDialog.querySelector("[data-newsletter-close]");
const emailOctopusForm = document.querySelector("#emailoctopus-form");
let emailOctopusLoaded = false;
let newsletterTrigger = null;

function loadEmailOctopusForm() {
  if (emailOctopusLoaded) return;
  emailOctopusLoaded = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://eomail5.com/form/fbe8cbe4-f419-11f1-bac1-457879d03393.js";
  script.dataset.form = "fbe8cbe4-f419-11f1-bac1-457879d03393";
  emailOctopusForm.append(script);
}

function openNewsletter(trigger = null) {
  if (newsletterDialog.open) return;
  newsletterTrigger = trigger;
  newsletterDialog.showModal();
  loadEmailOctopusForm();
  newsletterClose.focus();
}

function closeNewsletter() {
  if (newsletterDialog.open) newsletterDialog.close();
}

document.querySelectorAll("[data-newsletter-open]").forEach((button) => {
  button.addEventListener("click", () => openNewsletter(button));
});

newsletterClose.addEventListener("click", closeNewsletter);
newsletterDialog.addEventListener("click", (event) => {
  if (event.target === newsletterDialog) closeNewsletter();
});
newsletterDialog.addEventListener("close", () => {
  try {
    sessionStorage.setItem("armand-pop-newsletter-dismissed", "1");
  } catch {
    // The popup still works if browser storage is unavailable.
  }
  if (newsletterTrigger?.isConnected) newsletterTrigger.focus();
});

let newsletterDismissed = false;
try {
  newsletterDismissed = sessionStorage.getItem("armand-pop-newsletter-dismissed") === "1";
} catch {
  // Show the popup when browser storage is unavailable.
}
if (!newsletterDismissed) window.setTimeout(() => openNewsletter(), 900);

document.querySelector("#year").textContent = new Date().getFullYear();

const showList = document.querySelector("#show-list");
const showEmpty = document.querySelector("#show-empty");

function renderShows(events) {
  showList.replaceChildren();

  events.forEach((event) => {
    const date = event.datetime?.slice(0, 10);
    const name = event.title || event.venue?.name;
    if (!date || !name) return;

    const item = document.createElement("li");
    const time = document.createElement("time");
    const showName = document.createElement("span");
    const [year, month, day] = date.split("-").map(Number);

    time.dateTime = date;
    time.textContent = new Intl.DateTimeFormat("en", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, day)));
    showName.textContent = name;
    item.append(time, showName);

    const offers = Array.isArray(event.offers) ? event.offers : [];
    const ticketOffer = offers.find((offer) => offer.url && /ticket/i.test(offer.type || ""))
      || offers.find((offer) => offer.url);
    const actionUrl = ticketOffer?.url || event.url;
    if (actionUrl) {
      const eventLink = document.createElement("a");
      eventLink.className = "show-ticket";
      eventLink.href = actionUrl;
      eventLink.target = "_blank";
      eventLink.rel = "noopener noreferrer";
      eventLink.textContent = ticketOffer ? "Tickets" : "Event";
      item.append(eventLink);
    }

    showList.append(item);
  });

  showEmpty.hidden = showList.childElementCount > 0;
}

async function loadUpcomingShows() {
  if (!window.BANDSINTOWN_APP_ID) {
    showEmpty.textContent = "Shows unavailable";
    return;
  }

  try {
    const endpoint = new URL("https://rest.bandsintown.com/artists/id_15656466/events");
    endpoint.searchParams.set("app_id", window.BANDSINTOWN_APP_ID);
    endpoint.searchParams.set("date", "upcoming");
    const response = await fetch(endpoint);
    if (!response.ok) throw new Error("Show data request failed");

    const events = await response.json();
    if (!Array.isArray(events)) throw new Error("Show data was invalid");
    renderShows(events);
  } catch {
    showEmpty.textContent = "Shows unavailable";
  }
}

loadUpcomingShows();

const sectionLinks = [...document.querySelectorAll(".section-nav a")];
const sectionVisibility = new Map();
const galleryImages = [...document.querySelectorAll("[data-gallery-image]")];
const galleryScreens = sectionLinks
  .map((link) => document.querySelector(link.hash))
  .filter(Boolean);

function updateGalleryForScroll() {
  const scrollPosition = window.scrollY;
  const documentTop = (screen) => screen.getBoundingClientRect().top + scrollPosition;
  let screenIndex = galleryScreens.findIndex((screen, index) => {
    const nextScreen = galleryScreens[index + 1];
    return nextScreen && scrollPosition < documentTop(nextScreen);
  });
  if (screenIndex < 0) screenIndex = galleryScreens.length - 1;

  const currentScreen = galleryScreens[screenIndex];
  const nextScreen = galleryScreens[screenIndex + 1];
  const start = currentScreen ? documentTop(currentScreen) : 0;
  const end = nextScreen ? documentTop(nextScreen) : start;
  const progress = end > start
    ? Math.min(1, Math.max(0, (scrollPosition - start) / (end - start)))
    : 0;

  const currentImage = galleryImages.find(
    (image) => image.dataset.galleryImage === currentScreen?.dataset.galleryScreen,
  );

  galleryImages.forEach((image) => {
    image.style.display = "none";
    image.style.clipPath = "inset(0)";
    if (image instanceof HTMLVideoElement && image !== currentImage) image.pause();
  });

  if (currentImage) {
    currentImage.style.display = "block";
    if (currentImage instanceof HTMLVideoElement && currentImage.paused) {
      currentImage.play().catch(() => {});
    }
  }

  const nextImage = galleryImages.find(
    (image) => image.dataset.galleryImage === nextScreen?.dataset.galleryScreen,
  );
  if (nextImage && progress > 0) {
    nextImage.style.display = "block";
    nextImage.style.clipPath = `inset(${(1 - progress) * 100}% 0 0 0)`;
  }
}

window.addEventListener("scroll", updateGalleryForScroll, { passive: true });
window.addEventListener("resize", updateGalleryForScroll);
updateGalleryForScroll();

if ("IntersectionObserver" in window) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => sectionVisibility.set(entry.target.id, entry.intersectionRatio));
    const activeId = [...sectionVisibility.entries()]
      .filter(([, ratio]) => ratio > 0)
      .sort((a, b) => b[1] - a[1])[0]?.[0];

    if (!activeId) return;
    sectionLinks.forEach((link) => {
      if (link.hash === `#${activeId}`) link.setAttribute("aria-current", "step");
      else link.removeAttribute("aria-current");
    });
  }, { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] });

  sectionLinks.forEach((link) => {
    const section = document.querySelector(link.hash);
    if (section) sectionObserver.observe(section);
  });
}
