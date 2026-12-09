const newsletterDialog = document.querySelector("#newsletter-modal");
const newsletterClose = newsletterDialog.querySelector("[data-newsletter-close]");
let lastNewsletterTrigger = null;

function openNewsletter(trigger = null) {
  if (newsletterDialog.open) return;
  lastNewsletterTrigger = trigger;
  newsletterDialog.showModal();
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
    // The dialog still works when browser storage is unavailable.
  }
  if (lastNewsletterTrigger?.isConnected) lastNewsletterTrigger.focus();
});

function shouldShowNewsletter() {
  try {
    return sessionStorage.getItem("armand-pop-newsletter-dismissed") !== "1";
  } catch {
    return true;
  }
}

if (shouldShowNewsletter()) window.setTimeout(() => openNewsletter(), 900);
document.querySelector("#year").textContent = new Date().getFullYear();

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
