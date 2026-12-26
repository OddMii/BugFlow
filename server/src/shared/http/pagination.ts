export interface PaginationMetadata {
  page: number;
  limit: number;
  total: number; // items on all pages
  totalPages: number; // 0 when there are no items
  hasNextPage: boolean;
}

// The answer of every list that is sent one page at a time.
export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMetadata;
}

export const toPaginatedResponse = <T>(data: T[], page: number, limit: number, total: number): PaginatedResponse<T> => {
  const totalPages = Math.ceil(total / limit);
  return { data, pagination: { page, limit, total, totalPages, hasNextPage: page < totalPages } };
};
