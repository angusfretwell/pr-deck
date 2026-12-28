import { CloudOfflineIcon } from "@primer/octicons-react";
import { useQueryClient } from "@tanstack/react-query";
import { Analytics } from "@vercel/analytics/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Redirect, Route, Switch, useLocation } from "wouter";

import { QueryErrorEmpty } from "@/components/query-error-empty";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { AppShell } from "@/features/shell/app-shell";
import { errorMessage, isAuthError } from "@/github/api";
import { useSession } from "@/github/hooks";
import { useDarkMode, usePreferences } from "@/lib/preferences";
import { clearQueryCache } from "@/lib/query-cache";
import { OrgRoute } from "@/pages/org";
import { SetupScreen } from "@/pages/setup";
import type { Session } from "@/types";

function useFallbackPath(owners: string[]) {
  const lastPath = usePreferences((state) => state.lastPath);
  const lastOwner = lastPath?.split("/")[1];

  return lastPath !== null &&
    lastOwner !== undefined &&
    lastOwner !== "" &&
    owners.includes(lastOwner)
    ? lastPath
    : `/${owners[0]}`;
}

function RootRedirect({ owners }: { owners: string[] }) {
  return <Redirect to={useFallbackPath(owners)} replace />;
}

function OwnerNotFound({
  owner,
  hidden,
  owners,
}: {
  owner: string;
  hidden: boolean;
  owners: string[];
}) {
  const [, navigate] = useLocation();
  const fallbackPath = useFallbackPath(owners);

  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>
          {hidden ? `${owner} is hidden` : `No access to ${owner}`}
        </EmptyTitle>
        <EmptyDescription>
          {hidden
            ? "You hid this account from the account menu. Show it again there to see its pull requests."
            : "It isn't one of your accounts or organisations, or your token can't see it."}
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            navigate(fallbackPath, { replace: true });
          }}
        >
          Back to {fallbackPath.split("/")[1]}
        </Button>
      </EmptyContent>
    </Empty>
  );
}

function Dashboard({
  session,
  onSignOut,
}: {
  session: Session;
  onSignOut: () => void;
}) {
  const hiddenOwners = usePreferences((state) => state.hiddenOwners);

  const enabledOwners = useMemo(
    () => session.owners.filter((owner) => !hiddenOwners.includes(owner.login)),
    [session.owners, hiddenOwners]
  );

  const owners = enabledOwners.map((owner) => owner.login);

  return (
    <Switch>
      <Route path="/:org/:viewSlug?">
        {({ org, viewSlug }) => (
          <>
            <AppShell
              session={session}
              enabledOwners={enabledOwners}
              activeOwner={org}
              onSignOut={onSignOut}
            />
            {owners.includes(org) ? (
              <OrgRoute
                key={org}
                owner={org}
                owners={enabledOwners}
                viewSlug={viewSlug ?? null}
                viewer={session.viewer.login}
              />
            ) : (
              <OwnerNotFound
                owner={org}
                hidden={hiddenOwners.includes(org)}
                owners={owners}
              />
            )}
          </>
        )}
      </Route>
      <Route>
        <RootRedirect owners={owners} />
      </Route>
    </Switch>
  );
}

function Workspace({ onSignOut }: { onSignOut: () => void }) {
  const session = useSession();

  if (session.data !== undefined) {
    return <Dashboard session={session.data} onSignOut={onSignOut} />;
  }

  if (session.isError && !isAuthError(session.error)) {
    return (
      <QueryErrorEmpty
        icon={<CloudOfflineIcon />}
        title="Couldn't reach GitHub"
        result={session}
      />
    );
  }

  return (
    <div className="text-muted-foreground grid flex-1 place-items-center">
      <Spinner className="size-5" />
    </div>
  );
}

function App() {
  const queryClient = useQueryClient();
  const token = usePreferences((state) => state.token);
  const [authError, setAuthError] = useState<string | null>(null);
  const isDarkMode = useDarkMode();
  const signedIn = token !== null && token !== "";
  // WARNING: never report the real URL, it names private organisations and pull requests.
  const analyticsPage = signedIn ? "/dashboard" : "/setup";

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDarkMode);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", isDarkMode ? "#161616" : "#ffffff");
  }, [isDarkMode]);

  const signOut = useCallback((message: string | null) => {
    setAuthError(message);
    usePreferences.setState({ token: null });
    clearQueryCache();
  }, []);

  function signIn(newToken: string, session: Session) {
    clearQueryCache();
    usePreferences.setState({ token: newToken });
    queryClient.setQueryData(["session"], session);
    setAuthError(null);
  }

  useEffect(
    () =>
      queryClient.getQueryCache().subscribe((event) => {
        if (
          event.type === "updated" &&
          event.action.type === "error" &&
          isAuthError(event.action.error)
        ) {
          signOut(errorMessage(event.action.error));
        }
      }),
    [queryClient, signOut]
  );

  return (
    <div className="flex min-h-dvh flex-col pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] md:h-dvh">
      <Analytics route={analyticsPage} path={analyticsPage} />
      {signedIn ? (
        <Workspace
          onSignOut={() => {
            signOut(null);
          }}
        />
      ) : (
        <SetupScreen initialError={authError} onSignIn={signIn} />
      )}
    </div>
  );
}

export default App;
