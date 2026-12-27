export interface PaginationMetadata {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
}

// The server's answer for every list that comes one page at a time.
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMetadata;
}
