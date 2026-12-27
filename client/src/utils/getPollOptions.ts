interface PolledQuery {
  state: { data: unknown };
}

// After a failed first load there is nothing to refresh; polling would only make the error and the loading state take turns.
export const getPollOptions = (intervalMs: number) => ({
  refetchInterval: (query: PolledQuery): number | false => (query.state.data === undefined ? false : intervalMs),
  refetchIntervalInBackground: false,
});
