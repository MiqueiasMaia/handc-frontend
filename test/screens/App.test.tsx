import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { participant } from '../support/fakes';
import { within } from '@testing-library/react';
import { fakeServices, renderWith } from '../support/render';

const fill = (email: string, password: string) => {
  fireEvent.change(screen.getByLabelText('E-mail'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Senha'), { target: { value: password } });
};

describe('the gate', () => {
  it('shows the sign-in, and nothing else, until there is a session', async () => {
    const services = fakeServices();
    services.auth.token = null;
    services.api.participants = [participant(1)];

    renderWith(services, <App />);

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByText('HC-0001')).not.toBeInTheDocument();
    expect(services.api.listCalls).toHaveLength(0);
  });

  it('shows the handC logo on the sign-in, with its name for assistive technology', async () => {
    const services = fakeServices();
    services.auth.token = null;
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Entrar' });

    const logos = screen.getAllByRole('img', { name: 'handC' });

    expect(logos.length).toBeGreaterThan(0);
    for (const logo of logos) expect(logo).toHaveAttribute('src');
    expect(screen.getAllByText('Captura e análise do movimento das mãos').length).toBeGreaterThan(
      0,
    );
  });

  it('shows the handC mark in the rail, as decoration: the name sits beside it', async () => {
    const services = fakeServices();
    const view = renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Participantes' });

    await screen.findByText('Nenhum participante cadastrado.');
    const mark = view.container.querySelector('nav img');

    expect(mark).not.toBeNull();
    expect(mark).toHaveAttribute('alt', '');
    expect(mark).toHaveAttribute('src');
  });

  it('asks for both fields, and does not call the service without them', async () => {
    const services = fakeServices();
    services.auth.token = null;
    renderWith(services, <App />);

    fireEvent.click(await screen.findByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Informe e-mail e senha.');
    expect(services.auth.signIns).toHaveLength(0);
  });

  it.each([
    ['refused', 'E-mail ou senha incorretos.'],
    ['offline', 'Sem conexão com a internet.'],
    ['unavailable', 'O serviço de entrada não respondeu. Tente de novo.'],
    ['notConfigured', 'A entrada não está configurada nesta instalação.'],
  ] as const)('says "%s" and stays on the sign-in', async (kind, text) => {
    const services = fakeServices();
    services.auth.token = null;
    services.auth.result = { kind };
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Entrar' });

    fill('ana@example.org', 'wrong');
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(text);
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
  });

  it('opens the participants after a good sign-in', async () => {
    const services = fakeServices();
    services.auth.token = null;
    services.api.participants = [participant(1)];
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Entrar' });

    fill(' ana@example.org ', 'secret');
    fireEvent.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('HC-0001')).toBeInTheDocument();
    expect(services.auth.signIns).toEqual([['ana@example.org', 'secret']]);
  });

  it('signs in once when the form is submitted twice in the same instant', async () => {
    const services = fakeServices();
    services.auth.token = null;
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Entrar' });
    fill('ana@example.org', 'secret');
    const form = screen.getByRole('button', { name: 'Entrar' }).closest('form') as HTMLFormElement;

    act(() => {
      fireEvent.submit(form);
      fireEvent.submit(form);
    });

    await screen.findByRole('heading', { name: 'Participantes' });
    expect(services.auth.signIns).toHaveLength(1);
  });

  it('goes straight to the participants when a session is held, and signs out', async () => {
    const services = fakeServices();
    renderWith(services, <App />);

    expect(await screen.findByRole('heading', { name: 'Participantes' })).toBeInTheDocument();
    await screen.findByText('Nenhum participante cadastrado.');

    expect(screen.getByText('Ana Souza')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Usuário atual: Ana Souza/ }));
    fireEvent.click(screen.getByRole('menuitem', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(services.auth.token).toBeNull();
  });

  it('returns to the sign-in when the session ends on its own', async () => {
    const services = fakeServices();
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'Participantes' });
    await screen.findByText('Nenhum participante cadastrado.');

    act(() => services.auth.endSession());

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument(),
    );
  });
});

describe('the breadcrumb', () => {
  const trail = () => within(screen.getByRole('navigation', { name: 'Trilha de navegação' }));

  it('names the participants list', async () => {
    renderWith(fakeServices(), <App />);
    await screen.findByRole('heading', { name: 'Participantes' });

    expect(
      trail()
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Participantes']);
  });

  it('names the participant by study id once it is known, and links back', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    window.history.replaceState(null, '', '/participants/p-1');
    renderWith(services, <App />);

    await screen.findByRole('heading', { name: 'HC-0001' });

    await waitFor(() =>
      expect(
        trail()
          .getAllByRole('listitem')
          .map((li) => li.textContent?.replace('›', '').trim()),
      ).toEqual(['Participantes', 'HC-0001']),
    );
    fireEvent.click(trail().getByRole('button', { name: 'Participantes' }));
    expect(window.location.pathname).toBe('/');
    await screen.findByRole('button', { name: 'HC-0001' }); // the list loads
  });

  it('goes Participantes › HC-0001 › Análise on the analysis, and the middle step goes to the participant', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.frameCounts['c-1'] = 24;
    window.history.replaceState(null, '', '/participants/p-1/captures/c-1');
    renderWith(services, <App />);

    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    await waitFor(() =>
      expect(
        trail()
          .getAllByRole('listitem')
          .map((li) => li.textContent?.replace('›', '').trim()),
      ).toEqual(['Participantes', 'HC-0001', 'Análise']),
    );
    fireEvent.click(trail().getByRole('button', { name: 'HC-0001' }));
    expect(window.location.pathname).toBe('/participants/p-1');
    await screen.findByText('Nenhuma captura ainda.'); // the participant page loads
  });

  it('goes Participantes › HC-0001 › Captura on the capture screen', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    window.history.replaceState(null, '', '/participants/p-1/capture');
    renderWith(services, <App />);

    await waitFor(() =>
      expect(
        trail()
          .getAllByRole('listitem')
          .map((li) => li.textContent?.replace('›', '').trim()),
      ).toEqual(['Participantes', 'HC-0001', 'Captura']),
    );
  });

  it('forgets the participant when the person goes back to the list', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    window.history.replaceState(null, '', '/participants/p-1');
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'HC-0001' });
    await screen.findByText('Nenhuma captura ainda.');

    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos participantes' }));

    await screen.findByRole('heading', { name: 'Participantes' });
    expect(
      trail()
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual(['Participantes']);
  });

  it('does not carry the previous participant into the next one’s breadcrumb while it loads', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1), participant(2)];
    const known = services.api.participants;
    // The second participant never answers, so the breadcrumb has nothing but the previous one to show.
    services.api.getParticipant = (id) =>
      id === 'p-2'
        ? new Promise(() => undefined)
        : Promise.resolve(known.find((p) => p.id === id) ?? null);
    window.history.replaceState(null, '', '/participants/p-1');
    renderWith(services, <App />);
    await screen.findByRole('heading', { name: 'HC-0001' });
    await screen.findByText('Nenhuma captura ainda.');
    await waitFor(() => expect(trail().getAllByRole('listitem')).toHaveLength(2));

    fireEvent.click(screen.getByRole('button', { name: 'Voltar aos participantes' }));
    fireEvent.click(await screen.findByRole('button', { name: 'HC-0002' }));

    await waitFor(() => expect(window.location.pathname).toBe('/participants/p-2'));
    expect(
      trail()
        .getAllByRole('listitem')
        .map((li) => li.textContent?.replace('›', '').trim()),
    ).toEqual(['Participantes', '…']);
  });
});
