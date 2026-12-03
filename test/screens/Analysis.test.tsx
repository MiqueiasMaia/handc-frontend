import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { ApiError } from '../../src/client/api/types';
import { AnalysisScreen } from '../../src/screens/Analysis/AnalysisScreen';
import { participant } from '../support/fakes';
import { fakeServices, renderWith } from '../support/render';

function setup(frames = 24) {
  const services = fakeServices();
  services.api.participants = [participant(1)];
  services.api.frameCounts['c-1'] = frames;
  renderWith(services, <AnalysisScreen participantId="p-1" captureId="c-1" />);
  return services;
}
const apply = () => fireEvent.click(screen.getByRole('button', { name: 'Aplicar janela' }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

describe('AnalysisScreen: how regular the sampling was', () => {
  it('says the interval between frames, and is quiet when it is steady', async () => {
    setup();

    expect(
      await screen.findByText('Intervalo entre frames: mediana 10 ms (de 10 a 10 ms).'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/O intervalo varia/)).not.toBeInTheDocument();
  });

  it('warns when the longest interval is much longer than the shortest, and points to the "per second" column', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.frameCounts['c-1'] = 24;
    services.api.intervals['c-1'] = { median: 16.7, min: 10, max: 30 };
    renderWith(services, <AnalysisScreen participantId="p-1" captureId="c-1" />);

    const line = await screen.findByText(
      /Intervalo entre frames: mediana 16,7 ms \(de 10 a 30 ms\)\./,
    );

    expect(line).toHaveTextContent(
      'O intervalo varia: a captura não guardou todos os frames do sensor',
    );
    expect(line).toHaveTextContent('A coluna "por segundo" não.');
  });

  it.each([
    ['just under the ratio', { median: 12, min: 10, max: 14.9 }, false],
    ['just over it', { median: 12, min: 10, max: 15.1 }, true],
  ])('calls the sampling irregular only past a ratio of %s', async (_name, interval, warns) => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.frameCounts['c-1'] = 24;
    services.api.intervals['c-1'] = interval;
    renderWith(services, <AnalysisScreen participantId="p-1" captureId="c-1" />);
    await screen.findByText(/Intervalo entre frames/);

    expect(screen.queryByText(/O intervalo varia/) !== null).toBe(warns);
  });

  it('has a "per second" column heading and explains it', async () => {
    setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    expect(screen.getByRole('columnheader', { name: 'Mediana por segundo' })).toBeInTheDocument();
    expect(
      screen.getByText(/divide cada distância pelo tempo entre os dois frames/),
    ).toBeInTheDocument();
  });
});

describe('AnalysisScreen', () => {
  it('opens with the window the backend chose, and says which frames it analyses', async () => {
    const services = setup();

    expect(await screen.findByText('Analisando os frames 3 a 22 de 24.')).toBeInTheDocument();
    expect(screen.getByLabelText('Descartar no início (frames)')).toHaveValue(2);
    expect(screen.getByLabelText('Descartar no fim (frames)')).toHaveValue(2);
    expect(screen.getByText(/Participante HC-0001 · .* · 24 frames/)).toBeInTheDocument();
    expect(services.api.analysisCalls).toEqual(
      expect.arrayContaining([{ captureId: 'c-1', window: undefined }]),
    );
  });

  it('has a row for each of the 16 series with its unit and its median, mean and maximum', async () => {
    setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    const rows = screen
      .getAllByRole('row')
      .filter((r) => within(r).queryAllByRole('cell').length === 6);
    expect(rows).toHaveLength(16);
    const first = within(rows[0] as HTMLElement)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(first).toEqual([
      'Mão direita · Polegar (direção)',
      'vetor unitário',
      '0,5',
      '0,5',
      '0,5',
      '50',
    ]);
    const position = within(rows[6] as HTMLElement)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(position).toEqual(['Mão direita · Palma (posição)', 'mm', '3,5', '3,5', '3,5', '350']);
    const velocity = within(rows[15] as HTMLElement)
      .getAllByRole('cell')
      .map((c) => c.textContent);
    expect(velocity).toEqual(['Mão esquerda · Palma (velocidade)', 'mm/s', '8', '8', '8', '800']);
  });

  it('draws the three variation charts and the three dispersion charts, as the legacy screen grouped them', async () => {
    setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    const pictures = screen.getAllByRole('img').map((p) => p.getAttribute('aria-label'));
    expect(pictures).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^Dedos da mão direita: Polegar \(direção\), Indicador/),
        expect.stringMatching(/^Dedos da mão esquerda: /),
        expect.stringMatching(
          /^Velocidade das palmas: Mão direita · Palma \(velocidade\), Mão esquerda · Palma \(velocidade\)$/,
        ),
        expect.stringMatching(/^Direção e posição das palmas: /),
      ]),
    );
    expect(pictures.filter((p) => p?.startsWith('Dedos da mão direita'))).toHaveLength(2); // variation and dispersion
    const rightDab = document.querySelectorAll('path[data-series="d1"]');
    expect(rightDab).toHaveLength(2);
    expect(
      document.querySelector('path[data-series="d1"][data-points]')?.getAttribute('data-points'),
    ).toBe('24');
  });

  it('applies a window the person types, and shows the figures for it', async () => {
    const services = setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    type('Descartar no início (frames)', '5');
    type('Descartar no fim (frames)', '3');
    apply();

    expect(await screen.findByText('Analisando os frames 6 a 21 de 24.')).toBeInTheDocument();
    expect(services.api.analysisCalls.at(-1)).toEqual({
      captureId: 'c-1',
      window: { skipStart: 5, skipEnd: 3 },
    });
  });

  it.each([
    ['a start of 0', '0', '2'],
    ['a negative end', '2', '-1'],
    ['a fractional start', '1.5', '2'],
    ['an empty start', '', '2'],
  ])('refuses %s without asking the backend', async (_name, start, end) => {
    const services = setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');
    const calls = services.api.analysisCalls.length;

    type('Descartar no início (frames)', start);
    type('Descartar no fim (frames)', end);
    apply();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A janela não deixa nenhum frame para analisar.',
    );
    expect(services.api.analysisCalls).toHaveLength(calls);
  });

  it('keeps the analysis on screen and says so when the backend refuses the window', async () => {
    const services = setup();
    await screen.findByText('Analisando os frames 3 a 22 de 24.');

    type('Descartar no início (frames)', '12');
    type('Descartar no fim (frames)', '12');
    apply();

    expect(await screen.findByRole('alert')).toHaveTextContent('A janela não deixa nenhum frame');
    expect(screen.getByText('Analisando os frames 3 a 22 de 24.')).toBeInTheDocument();
    expect(services.api.analysisCalls.at(-1)?.window).toEqual({ skipStart: 12, skipEnd: 12 });
  });

  it('says when the capture does not exist', async () => {
    const services = fakeServices();
    renderWith(services, <AnalysisScreen participantId="p-1" captureId="ghost" />);

    expect(await screen.findByRole('alert')).toHaveTextContent('Captura não encontrada.');
    expect(screen.queryByRole('button', { name: 'Tentar de novo' })).not.toBeInTheDocument();
  });

  it('says when the analysis cannot be loaded, and tries again', async () => {
    const services = fakeServices();
    services.api.participants = [participant(1)];
    services.api.frameCounts['c-1'] = 24;
    services.api.analysisError = new ApiError(0, 'network');
    renderWith(services, <AnalysisScreen participantId="p-1" captureId="c-1" />);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível carregar a análise.',
    );
    services.api.analysisError = null;
    fireEvent.click(screen.getByRole('button', { name: 'Tentar de novo' }));

    expect(await screen.findByText('Analisando os frames 3 a 22 de 24.')).toBeInTheDocument();
  });

  it('goes back to the participant', async () => {
    setup();
    fireEvent.click(await screen.findByRole('button', { name: 'Voltar ao participante' }));

    await waitFor(() => expect(window.location.pathname).toBe('/participants/p-1'));
  });
});
