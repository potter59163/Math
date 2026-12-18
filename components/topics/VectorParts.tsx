import { LazyFormula, LazyInlineFormula } from '@/components/learn/LazyFormula';
import { th } from '@/lib/content/th';
import type { Item } from '@/lib/core/types';
import { choiceLatex, givenLatex, hasDrawing, promptParts } from '@/lib/topics/vector/display';
import { givenVectors } from '@/lib/topics/vector/format';
import type { VectorData, VectorItem } from '@/lib/topics/vector/types';
import { VectorFigure } from './VectorFigure';
import { ExpressShape } from './VectorShapes';

// What only a vector item draws: its givens in KaTeX, the figure of a geometry item, and the arrow
// over a named vector wherever one is written. Numbers all come from the engine.

/** The picture of an item: its geometry figure, or the fixed hexagon or box, or nothing. */
export function VectorDrawing({ data }: { data: unknown }) {
  const vector = data as VectorData;
  if ('figure' in vector) return <VectorFigure figure={vector.figure} />;
  if (vector.form === 'express_hexagon' || vector.form === 'express_box') {
    return <ExpressShape form={vector.form} />;
  }
  return null;
}

export function VectorGivens({ item }: { item: Item }) {
  const { data } = item as VectorItem;
  const givens = givenVectors(data);
  if (givens.length === 0 && !hasDrawing(data)) return null;
  return (
    <div className="flex flex-col gap-2">
      <VectorDrawing data={data} />
      {givens.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-lg">
          {givens.map((given) => (
            <LazyFormula key={given.label} latex={givenLatex(given)} />
          ))}
        </div>
      )}
    </div>
  );
}

export function VectorPrompt({ item }: { item: Item }) {
  return (
    <>
      {promptParts(item as VectorItem).map((part, index) =>
        'latex' in part ? (
          <LazyInlineFormula key={index} latex={part.latex} />
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function VectorChoiceLabel({ labelKey }: { labelKey: string }) {
  const latex = choiceLatex(labelKey);
  const text = th.vector.choices[labelKey as keyof typeof th.vector.choices];
  if (!latex) return text;
  return (
    <span role="img" aria-label={text}>
      <LazyInlineFormula latex={latex} />
    </span>
  );
}
