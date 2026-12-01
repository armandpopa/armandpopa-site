const footer = document.querySelector("#footer");
const pages = [...document.querySelectorAll(".page")];

function showPage(id) {
  const page = document.querySelector(`#${id}`);
  if (!page) return;
  page.classList.add("open");
  footer.classList.add("fixed");
}

function hidePage(page) {
  page.classList.remove("open");
  if (!pages.some((item) => item.classList.contains("open"))) {
    footer.classList.remove("fixed");
  }
}

document.querySelectorAll("[data-popup]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    showPage(link.dataset.popup);
  });
});

document.querySelectorAll(".page .underlay").forEach((underlay) => {
  underlay.addEventListener("click", () => hidePage(underlay.closest(".page")));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") pages.forEach(hidePage);
});

if (window.location.hash === "#tour") showPage("tour");
document.querySelector("#year").textContent = new Date().getFullYear();

document.querySelector("#signup-form").addEventListener("submit", (event) => {
  event.preventDefault();
  document.querySelector("#thankyou").style.display = "block";
  event.currentTarget.hidden = true;
});
