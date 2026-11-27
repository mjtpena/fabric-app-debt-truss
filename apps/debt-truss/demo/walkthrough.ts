import type { DemoScript } from '@x10/shared/demo';

export const script: DemoScript = {
  title: 'Truss — Tech-debt paydown & payback',
  scenes: [
    {
      id: 'step-1',
      say: ['Steel bridges stay standing because crews paint the girders in order of rust, not noise.'],
      run: async (h) => {
        await h.goto('/');
      },
    },
    {
      id: 'step-2',
      say: ['Truss turns your technical-debt register into a five-span through-truss bridge across a river at dusk.'],
      run: async (h) => {
        await h.goto('/');
      },
    },
    {
      id: 'step-3',
      say: ['Each span is a codebase area, member thickness is principal hours, and oxide blooms at the rate of sprint interest.'],
      run: async (h) => {
        await h.goto('/');
      },
    },
    {
      id: 'step-4',
      say: ['The water mark on the left pier shows the debt service ratio sitting above the fifteen-percent saturation line.'],
      run: async (h) => {
        await h.goto('/');
      },
    },
    {
      id: 'step-5',
      say: ['Switching to the Status lens highlights the swing-stage scaffolds on members planned for this sprint.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await h.click(page.getByRole('radiogroup', { name: 'Lens' }).getByRole('radio', { name: /Status/ }));
      },
    },
    {
      id: 'step-6',
      say: ['Today flags a fourteen-hour interest claim with no recent reading, which is blocked from sprint planning.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await h.click(page.getByRole('button', { name: /Rewrite legacy webhook dispatcher/ }));
      },
    },
    {
      id: 'step-7',
      say: ['The list view uses the exact same rank order as the bridge for every lens.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await h.click(page.getByRole('radio', { name: 'List' }));
      },
    },
    {
      id: 'step-8',
      say: ['View-as switches between the tech lead overview and an individual engineer’s owned members.'],
      run: async (h) => {
        const page = h.page;
        await h.goto('/');
        await h.click(page.getByRole('radio', { name: 'Bridge' }));
        await h.click(page.getByRole('button', { name: /My items/ }));
      },
    },
    {
      id: 'step-9',
      say: ['Paint plan runs the avalanche planner: highest interest rate first, never exceeding the sprint budget, with partial chunks of at least four hours.'],
      run: async (h) => {
        await h.goto('/plan');
      },
    },
    {
      id: 'step-10',
      say: ['Because the team is debt-saturated, the planner suggests raising the sprint debt share by five points.'],
      run: async (h) => {
        await h.goto('/plan');
      },
    },
    {
      id: 'step-11',
      say: ['Rust survey logs new debt with live break-even math and enforces lead-only acceptance with a twenty-character reason.'],
      run: async (h) => {
        await h.goto('/survey');
      },
    },
    {
      id: 'step-12',
      say: ['Swing stage records paydown hours so fresh grey-blue paint wipes across the bridge as work completes.'],
      run: async (h) => {
        await h.goto('/stage');
      },
    },
    {
      id: 'step-13',
      say: ['Gauge reading captures measured interest from incident logs or CI timings so claims are verified, not guessed.'],
      run: async (h) => {
        await h.goto('/gauge');
      },
    },
    {
      id: 'step-14',
      say: ['Inspection report produces a printable before-and-after summary of retired interest for the quarter.'],
      run: async (h) => {
        await h.goto('/report');
      },
    },
  ],
};
