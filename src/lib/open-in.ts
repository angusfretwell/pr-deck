import { usePreferences } from "@/lib/preferences";
import type { OpenIn } from "@/types";

const t3NewThreadUrl = window.matchMedia("(pointer: fine)").matches
  ? "t3code://new"
  : "https://app.t3.codes/new";

function t3PullRequestHref(url: string) {
  const [, owner, repo, , number] = new URL(url).pathname.split("/");

  const search = new URLSearchParams({
    repository: `${owner}/${repo}`,
    number,
    selectedUrl: url,
  });

  return `https://app.t3.codes/pull-requests?${search}`;
}

export const OPEN_IN_HREFS: Record<OpenIn, (url: string) => string> = {
  github: (url) => url,
  diffshub: (url) =>
    url.replace("https://github.com/", "https://diffshub.com/"),
  t3code: (url) => `${t3NewThreadUrl}?pr=${encodeURIComponent(url)}`,
  t3pr: t3PullRequestHref,
};

function hrefFor(openIn: OpenIn, url: string) {
  return (OPEN_IN_HREFS[openIn] ?? OPEN_IN_HREFS.github)(url);
}

export function useOpenInHref(url: string) {
  const openIn = usePreferences((state) => state.openIn);

  return hrefFor(openIn, url);
}

export function newTabProps(href: string) {
  return href.startsWith("https://")
    ? { target: "_blank", rel: "noopener noreferrer" }
    : {};
}

export function openPullRequest(url: string) {
  const href = hrefFor(usePreferences.getState().openIn, url);

  if (href.startsWith("https://")) {
    window.open(href, "_blank", "noopener,noreferrer");
  } else {
    window.location.assign(href);
  }
}
