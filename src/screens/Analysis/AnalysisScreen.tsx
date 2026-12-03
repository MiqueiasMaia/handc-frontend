import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { ApiError, type CaptureAnalysis } from '../../client/api/types';
import { ActionButton } from '../../components/ActionButton/ActionButton';
import { disabledWhen } from '../../components/ActionButton/disabledWhen';
import { Card } from '../../components/Card/Card';
import { LineChart } from '../../components/Chart/LineChart';
import { ScatterChart } from '../../components/Chart/ScatterChart';
import { PageHeader } from '../../components/PageHeader/PageHeader';
import { TextField } from '../../components/TextField/TextField';
import { SERIES_CODES, type SeriesCode } from '../../domain/series';
import { useCrumb } from '../../support/crumbContext';
import { paths } from '../../support/paths';
import { useRoute } from '../../support/routerContext';
import { seriesName, unitName } from '../../support/seriesLabels';
import { useServices } from '../../support/services';
import styles from './AnalysisScreen.module.css';

/** Props for {@link AnalysisScreen}. */
export interface AnalysisScreenProps {
  participantId: string;
  captureId: string;
}

type Load =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly notFound: boolean }
  | { readonly status: 'ready'; readonly analysis: CaptureAnalysis };

/** How much longer than the shortest interval the longest may be before the sampling is called irregular. */
export const IRREGULAR_RATIO = 1.5;

const FINGERS = (hand: 'd' | 'e'): SeriesCode[] =>
  [1, 2, 3, 4, 5].map((n) => `${hand}${n}` as SeriesCode);

/**
 * The analysis of one capture, as the legacy charts screen showed it: for each group of series, the variation
 * between frames (DAB) and the dispersion (x against y), plus a table with each series' median, mean and maximum.
 * The window (how many frames to leave out at each end) can be changed; the backend's default is shown first.
 */
export function AnalysisScreen({ participantId, captureId }: AnalysisScreenProps) {
  const { t, i18n } = useTranslation();
  const { api } = useServices();
  const { navigate } = useRoute();
  const [load, setLoad] = useState<Load>({ status: 'loading' });
  const [studyId, setStudyId] = useState<string | null>(null);
  const [startText, setStartText] = useState('');
  const [endText, setEndText] = useState('');
  const [windowError, setWindowError] = useState(false);
  const [applying, setApplying] = useState(false);
  useCrumb(studyId);

  const fetchAnalysis = useCallback(
    async (window?: { skipStart: number; skipEnd: number }) => {
      try {
        const analysis = await api.analyzeCapture(captureId, window);
        setLoad({ status: 'ready', analysis });
        setStartText(String(analysis.window.skipStart));
        setEndText(String(analysis.window.skipEnd));
        setWindowError(false);
      } catch (error) {
        if (error instanceof ApiError && error.code === 'invalid-dab-window') setWindowError(true);
        else
          setLoad({ status: 'error', notFound: error instanceof ApiError && error.status === 404 });
      }
    },
    [api, captureId],
  );

  useEffect(() => {
    setLoad({ status: 'loading' });
    void fetchAnalysis();
  }, [fetchAnalysis]);

  useEffect(() => {
    let active = true;
    api.getParticipant(participantId).then(
      (p) => active && setStudyId(p?.studyId ?? null),
      () => undefined,
    );
    return () => {
      active = false;
    };
  }, [api, participantId]);

  const apply = async (event: FormEvent) => {
    event.preventDefault();
    const skipStart = Number(startText);
    const skipEnd = Number(endText);
    if (applying) return;
    if (
      !Number.isInteger(skipStart) ||
      !Number.isInteger(skipEnd) ||
      startText.trim() === '' ||
      endText.trim() === '' ||
      skipStart < 1 ||
      skipEnd < 0
    ) {
      setWindowError(true);
      return;
    }
    setApplying(true);
    await fetchAnalysis({ skipStart, skipEnd });
    setApplying(false);
  };

  const number = new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 3 });
  const format = (value: number) => number.format(value);
  const dateTime = new Intl.DateTimeFormat(i18n.language, {
    dateStyle: 'short',
    timeStyle: 'short',
  });
  const back = {
    label: t('analysis.back'),
    onBack: () => navigate(paths.participant(participantId)),
  };

  if (load.status !== 'ready') {
    return (
      <div className={styles.page}>
        <PageHeader title={t('analysis.title')} back={back} />
        <Card>
          {load.status === 'loading' ? (
            <p className={styles.support}>{t('analysis.loading')}</p>
          ) : (
            <div className={styles.stack}>
              <p role="alert" className={styles.problem}>
                {load.notFound ? t('analysis.notFound') : t('analysis.loadError')}
              </p>
              {!load.notFound && (
                <ActionButton
                  variant="secondary"
                  label={t('analysis.retry')}
                  onClick={() => {
                    setLoad({ status: 'loading' });
                    void fetchAnalysis();
                  }}
                />
              )}
            </div>
          )}
        </Card>
      </div>
    );
  }

  const { window: used, series, intervalMs } = load.analysis;
  // Frames the sensor reported but the capture never stored make some intervals twice the others: the DAB follows them.
  const irregular = intervalMs.min > 0 && intervalMs.max / intervalMs.min > IRREGULAR_RATIO;
  const dab = (codes: SeriesCode[], withHand: boolean) =>
    codes.map((code) => ({
      key: code,
      label: seriesName(code, t, withHand),
      values: series[code].dab,
    }));
  const dispersion = (codes: SeriesCode[], withHand: boolean) =>
    codes.map((code) => ({
      key: code,
      label: seriesName(code, t, withHand),
      x: series[code].x,
      y: series[code].y,
    }));
  const dabAxes = {
    xLabel: t('analysis.frame'),
    yLabel: t('analysis.dabAxis'),
    format,
    xStart: used.skipStart,
  };
  const scatterAxes = { xLabel: t('analysis.x'), yLabel: t('analysis.y'), format };

  return (
    <div className={styles.page}>
      <PageHeader
        title={t('analysis.title')}
        lead={t('analysis.lead', {
          studyId: studyId ?? '…',
          date: dateTime.format(new Date(load.analysis.startedAt)),
          frames: load.analysis.frameCount,
        })}
        back={back}
      />

      <Card title={t('analysis.window')}>
        <form className={styles.window} noValidate onSubmit={(event) => void apply(event)}>
          <TextField
            label={t('analysis.skipStart')}
            type="number"
            min={1}
            value={startText}
            onChange={setStartText}
          />
          <TextField
            label={t('analysis.skipEnd')}
            type="number"
            min={0}
            value={endText}
            onChange={setEndText}
          />
          <ActionButton
            type="submit"
            variant="secondary"
            label={applying ? t('analysis.applying') : t('analysis.apply')}
            onClick={() => undefined}
            {...disabledWhen(applying ? t('analysis.applying') : null)}
          />
        </form>
        {windowError && (
          <p role="alert" className={styles.problem}>
            {t('analysis.invalidWindow')}
          </p>
        )}
        <p className={styles.support}>
          {t('analysis.using', {
            from: used.skipStart + 1,
            to: load.analysis.frameCount - used.skipEnd,
            total: load.analysis.frameCount,
          })}
        </p>
        <p className={irregular ? styles.warning : styles.support}>
          {t('analysis.interval', {
            median: format(load.analysis.intervalMs.median),
            min: format(load.analysis.intervalMs.min),
            max: format(load.analysis.intervalMs.max),
          })}
          {irregular && ` ${t('analysis.irregular')}`}
        </p>
      </Card>

      <Card title={t('analysis.summary')}>
        <p className={styles.support}>{t('analysis.summaryNote')}</p>
        <div className={styles.scroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>{t('analysis.series')}</th>
                <th>{t('analysis.unit')}</th>
                <th className={styles.number}>{t('analysis.median')}</th>
                <th className={styles.number}>{t('analysis.mean')}</th>
                <th className={styles.number}>{t('analysis.max')}</th>
                <th className={styles.number}>{t('analysis.medianPerSecond')}</th>
              </tr>
            </thead>
            <tbody>
              {SERIES_CODES.map((code) => (
                <tr key={code}>
                  <td>{seriesName(code, t)}</td>
                  <td>{unitName(code, t)}</td>
                  <td className={styles.number}>{format(series[code].summary.median)}</td>
                  <td className={styles.number}>{format(series[code].summary.mean)}</td>
                  <td className={styles.number}>{format(series[code].summary.max)}</td>
                  <td className={styles.number}>{format(series[code].perSecond.median)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={t('analysis.dabHeading')}>
        <div className={styles.charts}>
          <LineChart
            title={t('analysis.chart.rightFingers')}
            series={dab(FINGERS('d'), false)}
            {...dabAxes}
          />
          <LineChart
            title={t('analysis.chart.leftFingers')}
            series={dab(FINGERS('e'), false)}
            {...dabAxes}
          />
          <LineChart
            title={t('analysis.chart.palmVelocity')}
            series={dab(['dv', 'ev'], true)}
            {...dabAxes}
          />
        </div>
      </Card>

      <Card title={t('analysis.dispersionHeading')}>
        <div className={styles.charts}>
          <ScatterChart
            title={t('analysis.chart.rightFingers')}
            series={dispersion(FINGERS('d'), false)}
            {...scatterAxes}
          />
          <ScatterChart
            title={t('analysis.chart.leftFingers')}
            series={dispersion(FINGERS('e'), false)}
            {...scatterAxes}
          />
          <ScatterChart
            title={t('analysis.chart.palms')}
            series={dispersion(['dd', 'ed', 'dp', 'ep'], true)}
            {...scatterAxes}
          />
        </div>
      </Card>
    </div>
  );
}
