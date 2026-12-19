import { useState } from 'react';
import { Header, Title, Subtitle, ReportButton } from './IncidentsPanel.styled';
import BugReportForm from '../BugReportForm/BugReportForm';

const IncidentsPanel = () => {
  const [isFormOpen, setIsFormOpen] = useState(false);

  return (
    <section aria-labelledby="incidents-title">
      <Header>
        <div>
          <Title id="incidents-title">Incidents</Title>
          <Subtitle>Track and report issues in your project.</Subtitle>
        </div>
        <ReportButton type="button" onClick={() => setIsFormOpen(true)}>Report Bug +</ReportButton>
      </Header>
      {isFormOpen && <BugReportForm onClose={() => setIsFormOpen(false)} />}
    </section>
  );
};

export default IncidentsPanel;
