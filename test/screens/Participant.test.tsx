import { fireEvent, screen, within } from '@testing-library/react';
import { ParticipantScreen } from '../../src/screens/Participant/ParticipantScreen';
import { baseline, participant } from '../support/fakes';
import { fakeServices, renderWith } from '../support/render';

const capture = (id: string, startedAt: string, frameCount = 600) => ({
  id,
  startedAt,
  frameCount,
  recordedAt: startedAt,
});

describe('ParticipantScreen', () => {
  it('shows the study id as the title and the clinical data in words, never a name', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];

    renderWith(services, <ParticipantScreen participantId="p-1" />);

    expect(await screen.findByRole('heading', { name: 'HC-0001' })).toBeInTheDocument();
    const facts = screen.getByText('Gênero').closest('dl') as HTMLElement;
    expect(within(facts).getByText('Masculino')).toBeInTheDocument();
    expect(within(facts).getByText('Encefalopatia hepática grau 1')).toBeInTheDocument();
    expect(within(facts).getByText('Alcoolismo')).toBeInTheDocument();
    expect(within(facts).getByText(String(baseline.age))).toBeInTheDocument();
    expect(
      screen.getByText('Identificador do estudo; o nome nunca é guardado.'),
    ).toBeInTheDocument();
  });

  it('lists the captures as the backend gave them, each with a way into its analysis', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.captures['p-1'] = [
      capture('c-2', '2026-12-02T11:00:00.000Z', 600),
      capture('c-1', '2026-12-02T09:00:00.000Z', 50),
    ];

    renderWith(services, <ParticipantScreen participantId="p-1" />);

    const rows = await screen.findAllByRole('row');
    expect(rows).toHaveLength(3);
    expect(within(rows[1] as HTMLElement).getByText('600')).toBeInTheDocument();
    expect(within(rows[2] as HTMLElement).getByText('50')).toBeInTheDocument();
    fireEvent.click(within(rows[2] as HTMLElement).getByRole('button', { name: /^Analisar/ }));
    expect(window.location.pathname).toBe('/participants/p-1/captures/c-1');
  });

  it('says there are no captures yet, and starts one', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    renderWith(services, <ParticipantScreen participantId="p-1" />);

    expect(await screen.findByText('Nenhuma captura ainda.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Nova captura' }));

    expect(window.location.pathname).toBe('/participants/p-1/capture');
  });

  it('goes back to the participants', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    renderWith(services, <ParticipantScreen participantId="p-1" />);

    await screen.findByText('Nenhuma captura ainda.');
    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos participantes' }));

    expect(window.location.pathname).toBe('/');
  });

  it('says when the participant does not exist', async () => {
    renderWith(fakeServices(), <ParticipantScreen participantId="ghost" />);

    expect(await screen.findByText('Participante não encontrado.')).toBeInTheDocument();
    await screen.findByText('Nenhuma captura ainda.'); // the captures load too; let them settle
  });

  it('says when the captures cannot be loaded, and tries again', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.listCaptures = () => Promise.reject(new Error('down'));
    renderWith(services, <ParticipantScreen participantId="p-1" />);

    expect(await screen.findByText('Não foi possível carregar as capturas.')).toBeInTheDocument();
    services.api.listCaptures = () => Promise.resolve([]);
    fireEvent.click(screen.getAllByRole('button', { name: 'Tentar de novo' })[0] as HTMLElement);

    expect(await screen.findByText('Nenhuma captura ainda.')).toBeInTheDocument();
  });
});
