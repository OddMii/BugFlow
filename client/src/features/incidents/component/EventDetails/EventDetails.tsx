import type { ReactNode } from 'react';
import { Box, EventId } from './EventDetails.styled';

interface Props {
  id: string;
  eventId: string;
  children: ReactNode;
}

const EventDetails = ({ id, eventId, children }: Props) => (
  <Box id={id}>
    <EventId>{`Event ID: ${eventId}`}</EventId>
    {children}
  </Box>
);

export default EventDetails;
