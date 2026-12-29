const packageNames = ["ui-theme", "ui-react", "ui-react-select", "showcase"];
const versionPattern = /^\d+\.\d+\.\d+$/;

function packageSummary(identity) {
  if (
    identity?.schemaVersion !== 1 ||
    !["source", "release"].includes(identity.kind) ||
    !/^[a-f0-9]{40,64}$/.test(identity.sourceRevision) ||
    packageNames.some(
      (name) => !versionPattern.test(identity.packages?.[`@wintermuted/${name}`]?.version),
    )
  ) {
    throw new Error("Invalid documentation identity.");
  }
  const entries = Object.entries(identity.packages);
  if (
    entries.some(
      ([name, data]) =>
        !/^@wintermuted\/(?:ui-[a-z-]+|showcase)$/.test(name) ||
        !versionPattern.test(data?.version),
    )
  )
    throw new Error("Invalid documentation package identity.");
  return entries
    .map(([name, data]) => `${name.replace("@wintermuted/", "")} ${data.version}`)
    .join("; ");
}

export function documentationPaths(href) {
  const current = new URL("./", href);
  const match = /^(.*?)(?:previews\/pr-\d+\/|releases\/showcase-\d+\.\d+\.\d+\/)?showcase\/$/.exec(
    current.pathname,
  );
  if (!match) throw new Error("This location is not a supported showcase deployment.");
  const root = new URL(match[1], current);
  return {
    current,
    source: new URL("showcase/", root),
    index: new URL("releases/index.json", root),
  };
}

export function releaseChoices(index, indexUrl) {
  if (index?.schemaVersion !== 1 || !Array.isArray(index.snapshots)) {
    throw new Error("Invalid released documentation index.");
  }
  const tags = new Set();
  return index.snapshots
    .map((snapshot) => {
      const summary = packageSummary(snapshot);
      const version = snapshot.packages["@wintermuted/showcase"].version;
      if (
        snapshot.kind !== "release" ||
        snapshot.sourceDirty !== false ||
        snapshot.releaseTag !== `showcase@${version}` ||
        snapshot.path !== `./showcase-${version}/showcase/llms.txt` ||
        tags.has(snapshot.releaseTag) ||
        Object.entries(snapshot.packages).some(([name, entry]) => {
          if (name === "@wintermuted/showcase") return false;
          return (
            entry.registry !== "https://registry.npmjs.org" ||
            !/^[a-f0-9]{40}$/.test(entry.shasum) ||
            !/^sha512-[A-Za-z0-9+/]+=*$/.test(entry.integrity)
          );
        })
      ) {
        throw new Error("Invalid or duplicate sealed documentation snapshot.");
      }
      tags.add(snapshot.releaseTag);
      return {
        label: snapshot.releaseTag,
        summary,
        url: new URL("./", new URL(snapshot.path, indexUrl)).href,
      };
    })
    .sort((a, b) => {
      const left = a.label.slice(9).split(".").map(Number),
        right = b.label.slice(9).split(".").map(Number);
      return right[0] - left[0] || right[1] - left[1] || right[2] - left[2];
    });
}

export async function initializeVersions(
  window,
  fetcher = window.fetch.bind(window),
  navigate = (url) => window.location.assign(url),
) {
  const document = window.document;
  const select = document.querySelector(".docs-topbar-version");
  if (!select) return;
  const identityLabel = document.getElementById("docs-version-identity");
  const kindLabel = document.getElementById("docs-version-kind");
  const status = document.getElementById("docs-version-status");
  const fallback = document.getElementById("docs-version-fallback");
  const retry = document.getElementById("docs-version-retry");
  const details = document.querySelector(".docs-version-details");
  const control = details.querySelector("summary");
  function setStatus(message, state) {
    status.textContent = message;
    details.dataset.status = state;
    control.title = message;
  }
  document.addEventListener("click", (event) => {
    if (!details.contains(event.target)) details.open = false;
  });
  details.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && details.open) {
      details.open = false;
      details.querySelector("summary").focus();
      event.stopPropagation();
    }
  });
  let paths,
    currentIdentity,
    choices = [];
  async function request(url, json = true) {
    const response = await fetcher(url.href ?? url, {
      // Pages are checked after the host's redirects, such as a 307 from page.html to page;
      // the change handler then keeps only a final address inside the chosen version.
      redirect: json ? "error" : "follow",
      signal: AbortSignal.timeout(10000),
      headers: { Accept: json ? "application/json" : "text/html" },
    });
    if (!response.ok) {
      const error = new Error(`Request failed (${response.status}).`);
      error.status = response.status;
      throw error;
    }
    return json ? response.json() : response;
  }
  async function load() {
    retry.hidden = true;
    fallback.hidden = true;
    select.disabled = true;
    setStatus("Loading documentation versions...", "loading");
    try {
      paths = documentationPaths(window.location.href);
      currentIdentity = await request(new URL("agent-docs/documentation.json", paths.current));
      const summary = packageSummary(currentIdentity);
      const release = /\/releases\/showcase-(\d+\.\d+\.\d+)\/showcase\/$/.exec(
        paths.current.pathname,
      );
      if (
        currentIdentity.kind === "release" &&
        (currentIdentity.sourceDirty !== false ||
          currentIdentity.releaseTag !==
            `showcase@${currentIdentity.packages["@wintermuted/showcase"].version}`)
      ) {
        throw new Error("Invalid current release identity.");
      }
      if (
        release &&
        (currentIdentity.kind !== "release" ||
          currentIdentity.releaseTag !== `showcase@${release[1]}`)
      ) {
        throw new Error("Current documentation identity does not match its release URL.");
      }
      const label =
        currentIdentity.kind === "release"
          ? currentIdentity.releaseTag
          : paths.current.href === paths.source.href
            ? "Latest source"
            : "This PR preview (source)";
      kindLabel.textContent =
        currentIdentity.kind === "release"
          ? `Released docs: ${currentIdentity.releaseTag}`
          : "Source docs (not a release)";
      identityLabel.textContent = `${currentIdentity.kind === "release" ? "Released documentation" : "Source documentation (not a published package combination)"}: ${summary}.`;
      choices = [{ label, summary, url: paths.current.href }];
      select.replaceChildren(new window.Option(label, paths.current.href));
      const releases = releaseChoices(await request(paths.index), paths.index);
      if (paths.current.href !== paths.source.href) {
        choices.push({
          label: "Latest source",
          summary: "Current source, not a released package combination.",
          url: paths.source.href,
        });
      }
      choices.push(...releases.filter((choice) => choice.url !== paths.current.href));
      select.replaceChildren(
        ...choices.map((choice) => {
          const option = new window.Option(choice.label, choice.url);
          option.title = choice.summary;
          return option;
        }),
      );
      select.value = paths.current.href;
      select.disabled = choices.length < 2;
      setStatus(
        releases.length
          ? "Documentation versions ready."
          : "No sealed release snapshots are available yet.",
        releases.length ? "ready" : "warning",
      );
    } catch (failure) {
      setStatus(`Documentation versions unavailable: ${failure.message}`, "error");
      retry.hidden = false;
    }
  }
  select.addEventListener("change", async () => {
    const choice = choices.find((entry) => entry.url === select.value);
    if (!choice || choice.url === paths.current.href) return;
    select.disabled = true;
    fallback.hidden = true;
    setStatus(`Checking ${choice.label}...`, "loading");
    const page = new URL(window.location.href).pathname.split("/").pop() || "index.html";
    const destination = new URL(page, choice.url);
    try {
      const response = await request(destination, false);
      const arrived = new URL(response.url || destination.href);
      const root = new URL(choice.url);
      if (arrived.origin !== root.origin || !arrived.pathname.startsWith(root.pathname)) {
        throw new Error(`The page redirected outside ${choice.label}.`);
      }
      // Presets are tied to the originating theme; do not silently import one into another version.
      arrived.hash = window.location.hash.startsWith("#preset=") ? "" : window.location.hash;
      navigate(arrived.href);
    } catch (failure) {
      fallback.href = new URL("index.html", choice.url).href;
      fallback.textContent = `Open ${choice.label} documentation home`;
      fallback.hidden = false;
      setStatus(
        failure.status === 404
          ? `This page is not available in ${choice.label}. Open its documentation home instead.`
          : `Could not check the page in ${choice.label}: ${failure.message} Retry selecting it or open its documentation home.`,
        failure.status === 404 ? "warning" : "error",
      );
    } finally {
      select.value = paths.current.href;
      select.disabled = choices.length < 2;
    }
  });
  retry.addEventListener("click", load);
  await load();
}

if (typeof window !== "undefined") initializeVersions(window);
