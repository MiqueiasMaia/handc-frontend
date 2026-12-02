import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { App } from '../../src/App';
import { participant } from '../support/fakes';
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

    act(() => services.auth.endSession());

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument(),
    );
  });
});
