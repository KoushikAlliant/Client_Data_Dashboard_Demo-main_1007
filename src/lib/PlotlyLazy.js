import React from 'react';

const Plot = React.lazy(async () => {
  const Plotly = (await import('plotly.js-basic-dist-min')).default || (await import('plotly.js-basic-dist-min'));
  const createPlotlyComponent = (await import('react-plotly.js/factory')).default;
  const PlotComponent = createPlotlyComponent(Plotly);
  return { default: PlotComponent };
});

export default Plot;