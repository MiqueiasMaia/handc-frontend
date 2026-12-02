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
  choose('Gênero', 'Masculino');
  choose('Destreza', 'Destro');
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

    expect(window.location.pathname).toBe('/capture/p-1');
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
    return services;
  };

  it('has no name, document or contact field, by design', async () => {
    await open();

    expect(
      screen.queryByLabelText(/nome|name|cpf|documento|telefone|contato/i),
    ).not.toBeInTheDocument();
    expect(
      screen.getByText('O sistema guarda só o identificador do estudo, nunca o nome.'),
    ).toBeInTheDocument();
  });

  it('does not call the server with missing fields, and marks them', async () => {
    const services = await open();

    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Confira os campos destacados.');
    expect(screen.getByLabelText('Idade')).toHaveAttribute('aria-invalid', 'true');
    expect(services.api.registered).toHaveLength(0);
  });

  it.each(['-1', '121', '50.5'])('refuses the age %s', async (age) => {
    const services = await open();
    fillValidForm();
    type('Idade', age);

    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(services.api.registered).toHaveLength(0);
  });

  it('sends exactly the baseline once, then shows the new study id and reloads the list', async () => {
    const services = await open();
    fillValidForm();

    fireEvent.submit(
      screen.getByRole('button', { name: 'Cadastrar' }).closest('form') as HTMLFormElement,
    );

    expect(await screen.findByText('Participante HC-0001 cadastrado.')).toBeInTheDocument();
    expect(services.api.registered).toEqual([baseline]);
    expect(Object.keys(services.api.registered[0] ?? {}).sort()).toEqual(
      Object.keys(baseline).sort(),
    );
    expect(await screen.findByText('HC-0001')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Novo participante' })).not.toBeInTheDocument();
  });

  it('registers once when the form is submitted twice in the same instant', async () => {
    const services = await open();
    fillValidForm();
    const form = screen
      .getByRole('button', { name: 'Cadastrar' })
      .closest('form') as HTMLFormElement;

    // Both submits run before React re-renders, so only a lock that does not wait for a render holds.
    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    await screen.findByText('Participante HC-0001 cadastrado.');
    expect(services.api.registered).toHaveLength(1);
  });

  it('says nothing was registered when the server cannot be reached', async () => {
    const services = await open();
    fillValidForm();
    services.api.registerParticipant = () =>
      Promise.reject(Object.assign(new Error('x'), { status: 0, code: 'network' }));
    // The real client throws ApiError; the form tells it by `code`.
    const { ApiError } = await import('../../src/client/api/types');
    services.api.registerParticipant = () => Promise.reject(new ApiError(0, 'network'));

    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Sem conexão com o servidor. Nada foi cadastrado.',
    );
  });
});
