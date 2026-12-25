const refinementSheet = document.createElement("link");
refinementSheet.rel = "stylesheet";
refinementSheet.href = "./refinements.css?v=2";
document.head.append(refinementSheet);

const themeSections = [...document.querySelectorAll("[data-scene]")];
const themeObserver = new IntersectionObserver(
  (entries) => {
    const visible = entries
      .filter((entry) => entry.isIntersecting)
      .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
    if (visible) document.body.dataset.activeScene = visible.target.dataset.scene;
  },
  { threshold: [0.3, 0.55, 0.75] },
);
themeSections.forEach((section) => themeObserver.observe(section));

// The large top margin keeps this true for every position below the line, so jumping
// straight to a section works as well as scrolling there.
new IntersectionObserver(
  ([entry]) => document.body.classList.toggle("past-scenes", entry.isIntersecting),
  { rootMargin: "100000px 0px -90% 0px" },
).observe(document.querySelector("#about"));
