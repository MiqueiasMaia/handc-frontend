import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { PAGE_SIZE, ParticipantsScreen } from '../../src/screens/Participants/ParticipantsScreen';
import { baseline, participant } from '../support/fakes';
import { fakeServices, renderWith } from '../support/render';

const choose = (label: string, text: string) => {
  const select = screen.getByLabelText<HTMLSelectElement>(label);
  const option = Array.from(select.options).find((o) => o.text === text);
  fireEvent.change(select, { target: { value: option?.value } });
};
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

function fillValidForm() {
  type('Idade', '54');
  fireEvent.click(screen.getByRole('radio', { name: 'Masculino' }));
  fireEvent.click(screen.getByRole('radio', { name: 'Destro' }));
  choose('Escolaridade', 'Ensino médio incompleto');
  choose('Encefalopatia', 'Encefalopatia hepática grau 1');
  choose('Etiologia', 'Alcoolismo');
  type('Encefalopatia pregressa', 'no');
  type('Child-Pugh', 'B');
  type('MELD', '14');
}

describe('ParticipantsScreen', () => {
  it('lists the participants, with the encephalopathy as text', async () => {
    const services = fakeServices();
    services.api.participants = [participant(2), participant(1)];

    renderWith(services, <ParticipantsScreen />);

    const rows = await screen.findAllByRole('row');
    expect(rows).toHaveLength(3); // header + 2
    expect(within(rows[1] as HTMLElement).getByText('HC-0002')).toBeInTheDocument();
    expect(
      within(rows[1] as HTMLElement).getByText('Encefalopatia hepática grau 1'),
    ).toBeInTheDocument();
    // StrictMode runs the effect twice in development: the read is repeated, never different.
    expect(new Set(services.api.listCalls.map((c) => JSON.stringify(c)))).toEqual(
      new Set([JSON.stringify({ limit: PAGE_SIZE, offset: 0 })]),
    );
  });

  it('says so when there is nobody', async () => {
    renderWith(fakeServices(), <ParticipantsScreen />);

    expect(await screen.findByText('Nenhum participante cadastrado.')).toBeInTheDocument();
  });

  it('opens the capture of the chosen participant', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    renderWith(services, <ParticipantsScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'Capturar: HC-0001' }));

    expect(window.location.pathname).toBe('/participants/p-1/capture');
  });

  it('opens the participant’s page from the identifier', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    renderWith(services, <ParticipantsScreen />);

    fireEvent.click(await screen.findByRole('button', { name: 'HC-0001' }));

    expect(window.location.pathname).toBe('/participants/p-1');
  });

  it('shows a load failure and tries again', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.listError = true;
    renderWith(services, <ParticipantsScreen />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os participantes.',
    );
    services.api.listError = false;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('HC-0001')).toBeInTheDocument();
  });

  it('pages: a full page enables "older", and it asks for the next offset', async () => {
    const services = fakeServices();
    services.api.participants = Array.from({ length: PAGE_SIZE + 3 }, (_, i) => participant(i + 1));
    renderWith(services, <ParticipantsScreen />);
    await screen.findAllByRole('row');
    const newer = screen.getByRole('button', { name: 'Mais recentes' });
    expect(newer).toHaveAttribute('aria-disabled', 'true');

    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos' }));

    await waitFor(() =>
      expect(services.api.listCalls.at(-1)).toEqual({ limit: PAGE_SIZE, offset: PAGE_SIZE }),
    );
    expect(await screen.findAllByRole('row')).toHaveLength(4); // header + 3
    expect(screen.getByRole('button', { name: 'Mais antigos' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
});

describe('registering a participant', () => {
  const open = async () => {
    const services = fakeServices();
    renderWith(services, <ParticipantsScreen />);
    fireEvent.click(await screen.findByRole('button', { name: 'Cadastrar participante' }));
    await screen.findByRole('dialog');
    return services;
  };
  const submitButton = () => screen.getByRole('button', { name: 'Cadastrar' });

  it('opens as a dialog, with no name, document or contact field, by design', async () => {
    await open();

    expect(screen.getByRole('dialog', { name: 'Novo participante' })).toBeInTheDocument();
    expect(
      screen.queryByLabelText(/nome|name|cpf|documento|telefone|contato/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('O sistema guarda só o identificador do estudo, nunca o nome.'),
    ).toBeInTheDocument();
  });

  it('keeps the button off and says what is missing, one thing at a time', async () => {
    const services = await open();

    expect(submitButton()).toHaveAttribute('aria-disabled', 'true');
    expect(submitButton()).toHaveAccessibleDescription('Informe a idade, de 0 a 120.');
    type('Idade', '54');
    expect(submitButton()).toHaveAccessibleDescription('Escolha o gênero.');
    fireEvent.click(screen.getByRole('radio', { name: 'Masculino' }));
    expect(submitButton()).toHaveAccessibleDescription('Escolha a destreza.');
    expect(services.api.registered).toHaveLength(0);
  });

  it('does not register when an empty form is submitted anyway', async () => {
    const services = await open();

    fireEvent.submit(submitButton().closest('form') as HTMLFormElement);

    expect(services.api.registered).toHaveLength(0);
  });

  it.each(['-1', '121', '50.5', ''])('refuses the age %p, saying so', async (age) => {
    const services = await open();
    fillValidForm();
    type('Idade', age);

    expect(submitButton()).toHaveAttribute('aria-disabled', 'true');
    expect(submitButton()).toHaveAccessibleDescription('Informe a idade, de 0 a 120.');
    fireEvent.submit(submitButton().closest('form') as HTMLFormElement);
    expect(services.api.registered).toHaveLength(0);
  });

  it('sends exactly the baseline once, then shows the new study id and reloads the list', async () => {
    const services = await open();
    fillValidForm();
    expect(submitButton()).not.toHaveAttribute('aria-disabled');

    fireEvent.submit(submitButton().closest('form') as HTMLFormElement);

    expect(await screen.findByText('Participante HC-0001 cadastrado.')).toBeInTheDocument();
    expect(services.api.registered).toEqual([baseline]);
    expect(Object.keys(services.api.registered[0] ?? {}).sort()).toEqual(
      Object.keys(baseline).sort(),
    );
    expect(await screen.findByRole('cell', { name: 'HC-0001' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('registers once when the form is submitted twice in the same instant', async () => {
    const services = await open();
    fillValidForm();
    const form = submitButton().closest('form') as HTMLFormElement;

    // Both submits run before React re-renders, so only a lock that does not wait for a render holds.
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    await screen.findByText('Participante HC-0001 cadastrado.');
    expect(services.api.registered).toHaveLength(1);
  });

  it('says nothing was registered when the server cannot be reached, and keeps the form', async () => {
    const services = await open();
    fillValidForm();
    const { ApiError } = await import('../../src/client/api/types');
    services.api.registerParticipant = () => Promise.reject(new ApiError(0, 'network'));

    fireEvent.submit(submitButton().closest('form') as HTMLFormElement);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sem conexão com o servidor. Nada foi cadastrado.',
    );
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('cancels without registering', async () => {
    const services = await open();

    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(services.api.registered).toHaveLength(0);
  });
});
