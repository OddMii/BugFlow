import { useState, type SubmitEvent } from 'react';
import CountedTextarea from '../CountedTextarea/CountedTextarea';
import { RESOLUTION_NOTE_MAX_LENGTH } from '../../utils/bugReportValidation';
import { Form, Header, CloseButton, Question, Actions, Button } from './ResolveIncidentForm.styled';

interface Props {
  onConfirm: (resolutionNote: string) => void;
  onCancel: () => void;
}

const ResolveIncidentForm = ({ onConfirm, onCancel }: Props) => {
  const [note, setNote] = useState('');

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm(note);
  };

  return (
    <Form aria-labelledby="resolve-incident-title" onSubmit={submit}>
      <Header>
        <h3 id="resolve-incident-title">Resolve incident</h3>
        <CloseButton type="button" aria-label="Close" onClick={onCancel}>×</CloseButton>
      </Header>
      <Question>Are you sure you want to mark this incident as resolved?</Question>
      <CountedTextarea
        id="resolution-note"
        label="Resolution note (optional)"
        placeholder="Describe how the issue was fixed..."
        rows={3}
        autoFocus
        maxLength={RESOLUTION_NOTE_MAX_LENGTH}
        value={note}
        onChange={setNote}
      />
      <Actions>
        <Button type="button" onClick={onCancel}>Cancel</Button>
        <Button type="submit">Resolve incident</Button>
      </Actions>
    </Form>
  );
};

export default ResolveIncidentForm;
