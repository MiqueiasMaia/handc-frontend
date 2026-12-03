import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { PAGE_SIZE, ParticipantsScreen } from '../../src/screens/Participants/ParticipantsScreen';
import type { Participant } from '../../src/client/api/types';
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

/** `count` participants, newest first (HC-0001 the oldest), each with the class `classOf(n)`. */
function many(count: number, classOf: (n: number) => number = () => 3): Participant[] {
  return Array.from({ length: count }, (_, i) => {
    const n = count - i;
    return { ...participant(n), baseline: { ...baseline, encephalopathy: classOf(n) as 3 } };
  });
}
const search = (value: string) =>
  fireEvent.change(screen.getByRole('searchbox', { name: 'Buscar por identificador' }), {
    target: { value },
  });
const rowsOf = () => screen.queryAllByRole('row').slice(1);
const chip = (name: RegExp | string) => screen.getByRole('button', { name });

describe('searching', () => {
  it('asks for the typed identifier once typing pauses, from the first page, and shows what matches', async () => {
    const services = fakeServices();
    services.api.participants = many(5);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–5 de 5');

    search('0002');

    expect(await screen.findByText('1–1 de 1')).toBeInTheDocument();
    expect(rowsOf()).toHaveLength(1);
    expect(services.api.listCalls.at(-1)).toEqual({ limit: PAGE_SIZE, offset: 0, q: '0002' });
  });

  it('waits for typing to pause: nothing is asked between keys, and one question follows the last', async () => {
    const services = fakeServices();
    services.api.participants = many(5);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–5 de 5');
    const before = services.api.listCalls.length;
    const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    search('H');
    await act(() => pause(100)); // well under the delay: nothing is asked yet
    expect(services.api.listCalls).toHaveLength(before);
    search('HC-00');
    await act(() => pause(100));
    expect(services.api.listCalls).toHaveLength(before);
    search('HC-0003');
    await screen.findByText('1–1 de 1');

    expect(services.api.listCalls.slice(before).map((c) => c.q)).toEqual(['HC-0003']);
  });

  it('shows only the answer to the latest question, even when an older one arrives last', async () => {
    const services = fakeServices();
    services.api.participants = many(5);
    const pending: {
      resolve: (page: Awaited<ReturnType<typeof services.api.listParticipants>>) => void;
      q?: string;
    }[] = [];
    const real = services.api.listParticipants.bind(services.api);
    services.api.listParticipants = (query) =>
      query.q === undefined
        ? real(query)
        : new Promise((resolve) => pending.push({ resolve, q: query.q }));
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–5 de 5');

    search('0001');
    await waitFor(() => expect(pending).toHaveLength(1));
    search('0002');
    await waitFor(() => expect(pending).toHaveLength(2));
    const [older, newer] = pending;
    const answer = (q: string) => ({
      participants: services.api.participants.filter((p) => p.studyId.includes(q)),
      total: 1,
      counts: { 1: 0, 2: 0, 3: 1, 4: 0, 5: 0, 6: 0, 8: 0 },
    });
    act(() => {
      newer?.resolve(answer('0002'));
      older?.resolve(answer('0001')); // arrives last, and is stale
    });

    expect(await screen.findByRole('button', { name: 'HC-0002' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'HC-0001' })).not.toBeInTheDocument();
  });

  it('says nothing matches, and clears the search with one button', async () => {
    const services = fakeServices();
    services.api.participants = many(3);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–3 de 3');

    search('zzz');
    expect(await screen.findByText('Nenhum participante corresponde à busca.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Limpar filtros' }));

    expect(await screen.findByText('1–3 de 3')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar por identificador' })).toHaveValue('');
  });
});

describe('the class chips', () => {
  const mixed = () => many(6, (n) => (n <= 2 ? 1 : n === 3 ? 4 : 3));

  it('say how many participants each class has, show only classes that have any, and start on "Todos"', async () => {
    const services = fakeServices();
    services.api.participants = mixed();
    renderWith(services, <ParticipantsScreen />);

    expect(await chipFor('Todos')).toHaveTextContent('6');
    expect(chip(/^Sem presença/)).toHaveTextContent('2');
    expect(chip(/^Encefalopatia hepática grau 1/)).toHaveTextContent('3');
    expect(chip(/^Encefalopatia hepática grau 2/)).toHaveTextContent('1');
    expect(screen.queryByRole('button', { name: /grau 3/ })).not.toBeInTheDocument(); // nobody: no chip
    expect(chip(/^Todos/)).toHaveAttribute('aria-pressed', 'true');

    async function chipFor(name: string) {
      return screen.findByRole('button', { name: new RegExp(`^${name}`) });
    }
  });

  it('filter the list by their class, from the first page, and keep the other chips’ counts', async () => {
    const services = fakeServices();
    services.api.participants = mixed();
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–6 de 6');

    fireEvent.click(chip(/^Sem presença/));

    expect(await screen.findByText('1–2 de 2')).toBeInTheDocument();
    expect(services.api.listCalls.at(-1)).toEqual({
      limit: PAGE_SIZE,
      offset: 0,
      encephalopathy: 1,
    });
    expect(chip(/^Sem presença/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^Encefalopatia hepática grau 1/)).toHaveTextContent('3');
    fireEvent.click(chip(/^Todos/));
    expect(await screen.findByText('1–6 de 6')).toBeInTheDocument();
  });

  it('follow the search: each chip counts what the search leaves, and a chosen one stays even at zero', async () => {
    const services = fakeServices();
    services.api.participants = mixed();
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–6 de 6');
    fireEvent.click(chip(/^Sem presença/));
    await screen.findByText('1–2 de 2');

    search('0005'); // HC-0005 is class 3: nothing of the chosen class matches

    expect(await screen.findByText('Nenhum participante corresponde à busca.')).toBeInTheDocument();
    expect(chip(/^Sem presença/)).toHaveTextContent('0');
    expect(chip(/^Sem presença/)).toHaveAttribute('aria-pressed', 'true');
    expect(chip(/^Encefalopatia hepática grau 1/)).toHaveTextContent('1');
  });
});

describe('the range and the pager', () => {
  it('say where the page is in the total, and the pager follows the total', async () => {
    const services = fakeServices();
    services.api.participants = many(PAGE_SIZE + 3);
    renderWith(services, <ParticipantsScreen />);

    expect(await screen.findByText(`1–${PAGE_SIZE} de ${PAGE_SIZE + 3}`)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos' }));

    expect(
      await screen.findByText(`${PAGE_SIZE + 1}–${PAGE_SIZE + 3} de ${PAGE_SIZE + 3}`),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mais antigos' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    expect(screen.getByRole('button', { name: 'Mais recentes' })).not.toHaveAttribute(
      'aria-disabled',
    );
  });

  it('offer no older page when the total is an exact multiple of the page, and none at all when it fits', async () => {
    const services = fakeServices();
    services.api.participants = many(PAGE_SIZE);
    renderWith(services, <ParticipantsScreen />);

    await screen.findByText(`1–${PAGE_SIZE} de ${PAGE_SIZE}`);

    expect(screen.queryByRole('button', { name: 'Mais antigos' })).not.toBeInTheDocument();
  });

  it('offer no older page on the last page when the total is an exact multiple of the page', async () => {
    const services = fakeServices();
    services.api.participants = many(PAGE_SIZE * 2);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText(`1–${PAGE_SIZE} de ${PAGE_SIZE * 2}`);

    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos' }));

    await screen.findByText(`${PAGE_SIZE + 1}–${PAGE_SIZE * 2} de ${PAGE_SIZE * 2}`);
    expect(screen.getByRole('button', { name: 'Mais antigos' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });

  it('go back to the first page when the filter changes', async () => {
    const services = fakeServices();
    services.api.participants = many(PAGE_SIZE + 3);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText(`1–${PAGE_SIZE} de ${PAGE_SIZE + 3}`);
    fireEvent.click(screen.getByRole('button', { name: 'Mais antigos' }));
    await screen.findByText(`${PAGE_SIZE + 1}–${PAGE_SIZE + 3} de ${PAGE_SIZE + 3}`);

    fireEvent.click(chip(/^Encefalopatia hepática grau 1/));

    expect(await screen.findByText(`1–${PAGE_SIZE} de ${PAGE_SIZE + 3}`)).toBeInTheDocument();
    expect(services.api.listCalls.at(-1)).toEqual({
      limit: PAGE_SIZE,
      offset: 0,
      encephalopathy: 3,
    });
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

  it('clears the search and the class once someone is registered, so the new participant shows', async () => {
    const services = fakeServices();
    services.api.participants = many(3);
    renderWith(services, <ParticipantsScreen />);
    await screen.findByText('1–3 de 3');
    search('0002');
    await screen.findByText('1–1 de 1');
    fireEvent.click(screen.getByRole('button', { name: 'Cadastrar participante' }));
    await screen.findByRole('dialog');
    fillValidForm();

    fireEvent.submit(
      screen.getByRole('button', { name: 'Cadastrar' }).closest('form') as HTMLFormElement,
    );

    expect(await screen.findByText('1–4 de 4')).toBeInTheDocument();
    expect(screen.getByRole('searchbox', { name: 'Buscar por identificador' })).toHaveValue('');
    expect(chip(/^Todos/)).toHaveAttribute('aria-pressed', 'true');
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
