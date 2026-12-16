const newsletterDialog = document.querySelector("#newsletter-modal");
const newsletterClose = newsletterDialog.querySelector("[data-newsletter-close]");
const emailOctopusForm = document.querySelector("#emailoctopus-form");
let newsletterTrigger = null;

function loadEmailOctopusForm() {
  if (emailOctopusForm.dataset.loaded) return;
  emailOctopusForm.dataset.loaded = "true";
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
newsletterDialog.addEventListener("cancel", (event) => {
  event.preventDefault();
  closeNewsletter();
});
newsletterDialog.addEventListener("click", (event) => {
  if (event.target === newsletterDialog) closeNewsletter();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && newsletterDialog.open) closeNewsletter();
});
newsletterDialog.addEventListener("close", () => {
  if (newsletterTrigger?.isConnected) newsletterTrigger.focus();
});

const contactDialog = document.querySelector("#contact-dialog");
const contactTrigger = document.querySelector("[data-contact-open]");
const contactClose = contactDialog.querySelector("[data-contact-close]");
let contactFocusReturn = null;

function openContact() {
  contactFocusReturn = document.activeElement;
  contactDialog.hidden = false;
  document.body.classList.add("contact-open");
  contactClose.focus();
}

function closeContact() {
  if (contactDialog.hidden) return;
  contactDialog.hidden = true;
  document.body.classList.remove("contact-open");
  if (contactFocusReturn?.isConnected) contactFocusReturn.focus();
}

contactTrigger.addEventListener("click", openContact);
contactClose.addEventListener("click", closeContact);
contactDialog.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", closeContact);
});
contactDialog.addEventListener("click", (event) => {
  if (event.target === contactDialog) closeContact();
});
document.addEventListener("keydown", (event) => {
  if (contactDialog.hidden) return;
  if (event.key === "Escape") {
    event.preventDefault();
    closeContact();
    return;
  }
  if (event.key !== "Tab") return;
  const focusable = [...contactDialog.querySelectorAll("button:not([disabled]), a[href]")];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
});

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

  const hasShows = showList.childElementCount > 0;
  showEmpty.hidden = hasShows;
  if (!hasShows) showEmpty.textContent = "No upcoming shows";
}

async function loadUpcomingShows() {
  if (!window.BANDSINTOWN_APP_ID) {
    showEmpty.textContent = "Shows unavailable";
    return;
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 12000);
  try {
    const endpoint = new URL("https://rest.bandsintown.com/artists/id_15656466/events");
    endpoint.searchParams.set("app_id", window.BANDSINTOWN_APP_ID);
    endpoint.searchParams.set("date", "upcoming");
    const response = await fetch(endpoint, { signal: controller.signal, cache: "no-store" });
    if (!response.ok) throw new Error("Show data request failed");

    const events = await response.json();
    if (!Array.isArray(events)) throw new Error("Show data was invalid");
    renderShows(events);
  } catch {
    showEmpty.textContent = "Shows could not load. Please try again later.";
  } finally {
    window.clearTimeout(timeoutId);
  }
}

loadUpcomingShows();

const sectionLinks = [...document.querySelectorAll(".section-nav a")];
const sectionVisibility = new Map();
const galleryImages = [...document.querySelectorAll("[data-gallery-image]")];
const galleryScreens = sectionLinks
  .map((link) => document.querySelector(link.hash))
  .filter(Boolean);
const galleryImageByKey = new Map(
  galleryImages.map((image) => [image.dataset.galleryImage, image]),
);
const releaseVideo = galleryImageByKey.get("release");
const mobileVideoSource = window.matchMedia("(max-width: 900px)");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let activeGalleryImage = null;
let upcomingGalleryImage = null;
let activeGalleryVideo = null;
let galleryFrame = 0;

function setVideoSource() {
  if (!(releaseVideo instanceof HTMLVideoElement)) return;
  const source = mobileVideoSource.matches
    ? releaseVideo.dataset.mobileSrc
    : releaseVideo.dataset.desktopSrc;
  if (releaseVideo.getAttribute("src") === source || !source) return;

  releaseVideo.muted = true;
  releaseVideo.defaultMuted = true;
  releaseVideo.playsInline = true;
  releaseVideo.controls = false;
  releaseVideo.setAttribute("webkit-playsinline", "");
  releaseVideo.src = source;
  releaseVideo.load();
}

setVideoSource();
mobileVideoSource.addEventListener("change", setVideoSource);

function playGalleryVideo(video) {
  if (!video || !video.paused || video.dataset.playRequest === "pending" || document.visibilityState === "hidden") return;
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.dataset.playRequest = "pending";
  video.play().then(() => {
    delete video.dataset.playRequest;
    delete video.dataset.autoplayBlocked;
  }).catch(() => {
    delete video.dataset.playRequest;
    video.dataset.autoplayBlocked = "true";
  });
}

if (releaseVideo instanceof HTMLVideoElement) {
  releaseVideo.addEventListener("canplay", () => {
    if (activeGalleryVideo === releaseVideo) playGalleryVideo(releaseVideo);
  });
}

function decodeGalleryImage(image) {
  if (!(image instanceof HTMLImageElement) || image.naturalWidth === 0) return;
  image.decode?.().catch(() => {});
}

function renderGalleryForScroll() {
  galleryFrame = 0;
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

  sectionLinks.forEach((link, index) => {
    let fill = 0;
    if (index === screenIndex) fill = nextScreen ? 1 - progress : 1;
    if (nextScreen && index === screenIndex + 1) fill = progress;
    link.style.setProperty("--fill", fill.toFixed(3));
  });

  const currentImage = galleryImageByKey.get(currentScreen?.dataset.galleryScreen);
  const nextImage = galleryImageByKey.get(nextScreen?.dataset.galleryScreen);

  if (currentImage !== activeGalleryImage) {
    if (activeGalleryVideo && activeGalleryVideo !== currentImage) activeGalleryVideo.pause();
    galleryImages.forEach((image) => {
      image.style.display = "none";
      image.style.clipPath = "inset(0)";
    });
    activeGalleryImage = currentImage;
    if (currentImage) {
      currentImage.style.display = "block";
      decodeGalleryImage(currentImage);
    }
    if (currentImage instanceof HTMLVideoElement) {
      activeGalleryVideo = currentImage;
      playGalleryVideo(currentImage);
    } else {
      activeGalleryVideo = null;
    }
    upcomingGalleryImage = null;
  }

  if (nextImage !== upcomingGalleryImage) {
    if (upcomingGalleryImage && upcomingGalleryImage !== activeGalleryImage) {
      upcomingGalleryImage.style.display = "none";
      upcomingGalleryImage.style.clipPath = "inset(0)";
    }
    upcomingGalleryImage = nextImage;
    if (nextImage && nextImage !== activeGalleryImage) {
      nextImage.style.display = "block";
      nextImage.style.clipPath = "inset(100% 0 0 0)";
      decodeGalleryImage(nextImage);
    }
  }

  if (nextImage && nextImage !== activeGalleryImage) {
    nextImage.style.clipPath = reducedMotion.matches
      ? "inset(100% 0 0 0)"
      : `inset(${(1 - progress) * 100}% 0 0 0)`;
  }
}

function updateGalleryForScroll() {
  if (!galleryFrame) galleryFrame = window.requestAnimationFrame(renderGalleryForScroll);
}

window.addEventListener("scroll", updateGalleryForScroll, { passive: true });
window.addEventListener("resize", updateGalleryForScroll, { passive: true });
window.visualViewport?.addEventListener("resize", updateGalleryForScroll, { passive: true });
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && activeGalleryVideo) {
    playGalleryVideo(activeGalleryVideo);
  }
});
document.addEventListener("pointerdown", () => {
  if (activeGalleryVideo?.dataset.autoplayBlocked === "true") {
    playGalleryVideo(activeGalleryVideo);
  }
}, { passive: true });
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
