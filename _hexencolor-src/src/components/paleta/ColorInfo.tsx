import { valuesOf } from '../../lib/format';
import { useColorName } from '../../lib/names-loader';
import { entry, randomHex, updateColor } from '../../lib/palette/model';
import { store } from '../../state/store';
import { PickerPanel } from '../ColorPicker';
import { HexInput } from '../HexInput';
import { IconDice } from '../icons';
import { inkOn } from '../PaletteControls';
import { CopyCell, Section, useFocusColor } from './common';
import { useCallback, useRef, useState } from 'react';
import { useDismiss } from '../../lib/useDismiss';

/** 1. Información del color: color grande con su hex editable al centro y cuadrícula de valores copiables. */
export function ColorInfo() {
  const { hex, isPreview, entry: current, palette } = useFocusColor();
  const name = useColorName(hex);
  const [picker, setPicker] = useState(false);
  const pickWrap = useRef<HTMLDivElement>(null);
  const closePicker = useCallback(() => setPicker(false), []);
  useDismiss(picker, pickWrap, closePicker);
  if (!hex || !palette) return null;
  const v = valuesOf(hex);

  const setHex = (h: string) => {
    if (isPreview || !current) store.setPreview(h);
    else store.edit((s) => ({ ...s, colors: updateColor(s.colors, current.id, { hex: h }) }), undefined, `color:${current.id}`);
  };
  const addPreview = () => {
    const e = entry(hex);
    store.edit((s) => ({ ...s, colors: [...s.colors, e] }));
    store.select(e.id);
  };

  return (
    <Section id="info" title="Información del color">
      <div className="flex flex-col gap-2">
        <p className="text-lg font-bold">
          {name ? name.name : 'Buscando nombre…'}
          {name && <span className="ml-2 text-sm font-normal text-muted">{name.exact ? 'nombre exacto' : 'nombre aproximado'} · familia {name.family.toLowerCase()}</span>}
        </p>
        {isPreview && <p className="text-sm">Vista previa: este color todavía no está en la paleta.</p>}
      </div>
      <div
        data-muestra
        className="flex min-h-56 flex-col items-center justify-center gap-3 rounded-2xl border border-line p-4"
        style={{ background: hex, color: inkOn(hex) }}
      >
        <HexInput label="Hex del color en foco" value={hex} onChange={setHex} className="w-44 text-xl" />
      </div>
      <div className="flex flex-wrap gap-2">
        <div ref={pickWrap} className="relative">
          <button type="button" className="btn" aria-expanded={picker} onClick={() => setPicker((o) => !o)}>Editar con selector</button>
          {picker && <PickerPanel value={hex} onChange={setHex} palette={palette.colors.map((c) => c.hex)} onDone={closePicker} />}
        </div>
        <button type="button" className="btn" onClick={() => store.setPreview(randomHex())}>
          <IconDice width={16} height={16} /> Ver un color al azar
        </button>
        {isPreview && (
          <>
            <button type="button" className="btn-primary" onClick={addPreview}>Agregar a la paleta</button>
            <button type="button" className="btn" onClick={() => store.setPreview(null)}>Descartar</button>
          </>
        )}
      </div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <CopyCell label="Hex" value={v.hex} />
        <CopyCell label="RGB" value={v.rgb} />
        <CopyCell label="HSL" value={v.hsl} />
        <CopyCell label="CMYK" value={v.cmyk} note="aprox." />
        <CopyCell label="HSV" value={v.hsv} />
        <CopyCell label="XYZ" value={v.xyz} />
        <CopyCell label="Web seguro" value={v.webSafe} />
        <CopyCell label="Temperatura" value={v.temp === 'Sin dato' ? v.temp : `≈ ${v.temp}`} />
      </div>
      <p className="text-xs text-muted">Toca un valor para copiarlo. El CMYK es aproximado: se calcula sin perfil ICC.</p>
    </Section>
  );
}
