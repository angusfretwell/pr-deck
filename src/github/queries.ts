const gql = String.raw;

export const PAGE_SIZE = 100;

export function searchQuery(owner: string) {
  return `is:pr is:open archived:false user:${owner} sort:updated-desc`;
}

export const SESSION_QUERY = gql`
  query Session {
    viewer {
      login
      name
      avatarUrl
      organizations(first: 100) {
        nodes {
          login
          name
          avatarUrl
        }
      }
    }
  }
`;

export const PULL_REQUESTS_QUERY = gql`
  query PullRequests(
    $owner: String!
    $search: String!
    $first: Int!
    $after: String
  ) {
    repositoryOwner(login: $owner) {
      login
    }
    search(query: $search, type: ISSUE, first: $first, after: $after) {
      issueCount
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        __typename
        ... on PullRequest {
          id
          number
          title
          url
          isDraft
          timelineItems {
            updatedAt
          }
          headRefName
          baseRefName
          isCrossRepository
          repository {
            name
            owner {
              login
            }
          }
          author {
            login
            avatarUrl
          }
        }
      }
    }
  }
`;

export const PULL_REQUEST_STATUS_QUERY = gql`
  query PullRequestStatus($ids: [ID!]!) {
    nodes(ids: $ids) {
      __typename
      ... on PullRequest {
        id
        mergeable
        reviewDecision
        author {
          login
        }
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup {
                state
              }
            }
          }
        }
        latestReviews(first: 100) {
          nodes {
            state
            author {
              login
              avatarUrl
            }
          }
        }
        latestOpinionatedReviews(first: 100) {
          nodes {
            state
            author {
              login
              avatarUrl
            }
          }
        }
        reviewRequests(first: 100) {
          nodes {
            requestedReviewer {
              __typename
              ... on User {
                login
              }
              ... on Team {
                slug
              }
            }
          }
        }
      }
    }
  }
`;

export const MERGEABILITY_QUERY = gql`
  query Mergeability($ids: [ID!]!) {
    nodes(ids: $ids) {
      __typename
      ... on PullRequest {
        id
        mergeable
      }
    }
  }
`;

export const VIEWER_TEAMS_QUERY = gql`
  query ViewerTeams($owner: String!, $viewer: String!) {
    repositoryOwner(login: $owner) {
      __typename
      ... on Organization {
        teams(first: 100, userLogins: [$viewer]) {
          nodes {
            slug
          }
        }
      }
    }
  }
`;

export const PULL_REQUEST_DETAIL_QUERY = gql`
  query PullRequestDetail($id: ID!) {
    node(id: $id) {
      __typename
      ... on PullRequest {
        bodyHTML
        additions
        deletions
        changedFiles
        commits(last: 1) {
          nodes {
            commit {
              statusCheckRollup {
                contexts(first: 100) {
                  nodes {
                    __typename
                    ... on CheckRun {
                      name
                      status
                      conclusion
                      startedAt
                      completedAt
                      detailsUrl
                      isRequired(pullRequestId: $id)
                    }
                    ... on StatusContext {
                      context
                      state
                      targetUrl
                      isRequired(pullRequestId: $id)
                    }
                  }
                }
              }
            }
          }
        }
        files(first: 100) {
          nodes {
            path
            additions
            deletions
          }
        }
      }
    }
  }
`;
