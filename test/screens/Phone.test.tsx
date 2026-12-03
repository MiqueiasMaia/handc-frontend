import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { App } from '../../src/App';
import i18n from '../../src/i18n';
import { participant } from '../support/fakes';
import { fakeServices, renderWith } from '../support/render';
import { resetViewport, setViewport } from '../support/viewport';

beforeEach(() => setViewport(true));
afterEach(async () => {
  resetViewport();
  localStorage.removeItem('handc.language');
  await i18n.changeLanguage('pt-BR');
});

function phoneApp(path = '/') {
  const services = fakeServices();
  services.api.participants = [participant(2), participant(1)];
  services.api.frameCounts['c-1'] = 24;
  window.history.replaceState(null, '', path);
  renderWith(services, <App />);
  return services;
}

describe('the phone', () => {
  it('has no rail and no computer top bar: the mark, the name and the person’s initials', async () => {
    phoneApp();
    await screen.findByRole('heading', { name: 'Participantes' });

    expect(
      screen.queryByRole('navigation', { name: 'Navegação principal' }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Trilha de navegação' }),
    ).not.toBeInTheDocument();
    expect(screen.queryByText('Confortável')).not.toBeInTheDocument();
    expect(screen.getByText('handC')).toBeInTheDocument();
    expect(screen.getByText('AS')).toBeInTheDocument(); // Ana Souza
    expect(screen.getByRole('button', { name: /Usuário atual: Ana Souza/ })).toBeInTheDocument();
  });

  it('shows the participants as cards, not a table, with no way to start a capture', async () => {
    phoneApp();
    await screen.findByRole('button', { name: 'HC-0002' });

    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getAllByRole('listitem').length).toBeGreaterThanOrEqual(2);
    const card = screen.getByRole('button', { name: 'HC-0001' }).closest('li') as HTMLElement;
    expect(within(card).getByText('Encefalopatia hepática grau 1')).toBeInTheDocument();
    expect(within(card).getByText(/54 anos · /)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Capturar/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Atualizar' })).not.toBeInTheDocument(); // the header would stretch it
    expect(
      screen.getByText('A captura é feita no computador com o Leap Motion.'),
    ).toBeInTheDocument();
  });

  it('opens a participant from its card, and goes back with the bar’s way back, named', async () => {
    phoneApp();
    fireEvent.click(await screen.findByRole('button', { name: 'HC-0002' }));
    await screen.findByRole('heading', { name: 'HC-0002' });

    const back = screen.getByRole('button', { name: 'Voltar para Participantes' });
    expect(back).toHaveTextContent('Participantes');
    await screen.findByText('Nenhuma captura ainda.');
    fireEvent.click(back);

    expect(window.location.pathname).toBe('/');
    await screen.findByRole('button', { name: 'HC-0002' });
  });

  it('offers no new capture on the participant page, and says where captures are made', async () => {
    phoneApp('/participants/p-1');
    await screen.findByRole('heading', { name: 'HC-0001' });
    await screen.findByText('Nenhuma captura ainda.');

    expect(screen.queryByRole('button', { name: 'Nova captura' })).not.toBeInTheDocument();
    expect(
      screen.getByText('A captura é feita no computador com o Leap Motion.'),
    ).toBeInTheDocument();
  });

  it('does not listen to the sensor on the capture route, only says a computer is needed, and goes back to the participant', async () => {
    const services = phoneApp('/participants/p-1/capture');

    expect(
      await screen.findByText(/A captura exige o Leap Motion ligado a um computador/),
    ).toBeInTheDocument();
    expect(services.sensor.connects).toBe(0);
    expect(screen.queryByRole('button', { name: /Iniciar/ })).not.toBeInTheDocument();
    fireEvent.click(await screen.findByRole('button', { name: 'Voltar para HC-0001' }));
    expect(window.location.pathname).toBe('/participants/p-1');
    await screen.findByText('Nenhuma captura ainda.');
  });

  it('names the participant in the way back from an analysis', async () => {
    phoneApp('/participants/p-1/captures/c-1');
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    fireEvent.click(await screen.findByRole('button', { name: 'Voltar para HC-0001' }));

    expect(window.location.pathname).toBe('/participants/p-1');
    await screen.findByText('Nenhuma captura ainda.');
  });

  it('keeps the summary table inside a scrolling box, so the page never scrolls sideways', async () => {
    phoneApp('/participants/p-1/captures/c-1');
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    const table = screen.getAllByRole('table')[0] as HTMLElement;

    expect(table.parentElement?.className).toContain('scroll');
  });
});

describe('the phone’s account menu', () => {
  it('switches the language, remembering it', async () => {
    phoneApp();
    fireEvent.click(await screen.findByRole('button', { name: /Usuário atual: Ana Souza/ }));

    fireEvent.click(await screen.findByRole('menuitem', { name: 'English' }));

    expect(await screen.findByRole('heading', { name: 'Participants' })).toBeInTheDocument();
    expect(localStorage.getItem('handc.language')).toBe('en');
  });

  it('signs out', async () => {
    phoneApp();
    fireEvent.click(await screen.findByRole('button', { name: /Usuário atual: Ana Souza/ }));

    fireEvent.click(await screen.findByRole('menuitem', { name: 'Sair' }));

    await waitFor(() =>
      expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument(),
    );
  });
});

describe('the computer, for contrast', () => {
  it('keeps the rail, the breadcrumb, the table and the capture button', async () => {
    resetViewport();
    phoneApp();
    await screen.findByRole('cell', { name: 'HC-0002' }).catch(() => undefined);
    await screen.findByRole('table');

    expect(screen.getByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Trilha de navegação' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Capturar: HC-0002' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Atualizar' })).toBeInTheDocument();
  });
});
