import { usePreferences } from "@/lib/preferences";
import type { OpenIn } from "@/types";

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
  t3code: (url) => `https://app.t3.codes/new?pr=${encodeURIComponent(url)}`,
  t3pr: t3PullRequestHref,
};

function hrefFor(openIn: OpenIn, url: string) {
  return (OPEN_IN_HREFS[openIn] ?? OPEN_IN_HREFS.github)(url);
}

export function useOpenInHref(url: string) {
  const openIn = usePreferences((state) => state.openIn);

  return hrefFor(openIn, url);
}

export function openPullRequest(url: string) {
  window.open(
    hrefFor(usePreferences.getState().openIn, url),
    "_blank",
    "noopener,noreferrer"
  );
}
