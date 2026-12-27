export type DemoStep =
  | 'rest'
  | 'lifted' // The card is off the list and follows the pointer.
  | 'over' // The form shows where the card will land.
  | 'added'
  | 'opened'

interface DemoOptions {
  phone: boolean
  // Shows one frame from the middle, for reduced motion and the pause button.
  still: boolean
  onStep: (step: DemoStep) => void
}

type Point = { x: number; y: number }

const EASE = 'cubic-bezier(0.45, 0.05, 0.25, 1)'
const TILT = ' rotate(-2deg)'

const at = ({ x, y }: Point, extra = '') => `translate(${x}px, ${y}px)${extra}`
const plus = (a: Point, b: Point) => ({ x: a.x + b.x, y: a.y + b.y })
const minus = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y })

/** Runs the components demo inside its element. Returns how to stop it. */
export function startDemo(
  demo: HTMLElement,
  { phone, still, onStep }: DemoOptions
) {
  let animations: Animation[] = []

  const part = (name: string) =>
    demo.querySelector<HTMLElement>(`[data-demo="${name}"]`)!

  // Canceling an animation rejects its promise, which ends play() below.
  function animate(
    element: HTMLElement,
    frames: Keyframe[],
    duration: number,
    easing = EASE
  ) {
    const options = { duration, easing, fill: 'forwards' } as const
    const animation = element.animate(frames, options)
    animations.push(animation)
    animation.finished.catch(() => {})
    return animation.finished
  }

  // An animation of nothing, so that reset() also ends a wait.
  const wait = (ms: number) => animate(demo, [], ms)

  function reset() {
    animations.forEach((animation) => animation.cancel())
    animations = []
    onStep('rest')
  }

  // Where a point of an element is, from the demo's top left corner.
  function locate(element: Element, across = 0, down = 0): Point {
    const box = element.getBoundingClientRect()
    const origin = demo.getBoundingClientRect()
    return {
      x: box.left - origin.left + box.width * across,
      y: box.top - origin.top + box.height * down
    }
  }

  // The card's only text button besides its title is Add.
  const addButton = () => [...part('card').querySelectorAll('button')].at(-1)!

  function measureDrag() {
    const card = part('card')
    const slot = part('slot')
    const ghost = part('ghost')
    ghost.style.width = `${card.offsetWidth}px`

    const from = locate(card)
    const grip = locate(card.querySelector('svg')!, 0.5, 0.5)
    const to = plus(locate(slot), { x: slot.offsetWidth * 0.62, y: 12 })
    return { ghost, from, grip, to, hold: minus(grip, from) }
  }

  async function drag() {
    const pointer = part('pointer')
    const { ghost, from, grip, to, hold } = measureDrag()
    const nudge = { x: -6, y: -6 }
    const lifted = plus(from, nudge)
    const drop = plus(to, hold)

    await animate(
      pointer,
      [
        { opacity: 0, transform: at(plus(grip, { x: 150, y: 190 })) },
        { opacity: 1, offset: 0.25 },
        { opacity: 1, transform: at(grip) }
      ],
      850
    )
    await wait(200)

    onStep('lifted')
    void animate(
      pointer,
      [{ transform: at(grip) }, { transform: at(plus(grip, nudge)) }],
      220
    )
    void animate(
      ghost,
      [
        { opacity: 0, transform: at(from) },
        { opacity: 0.96, transform: at(lifted, TILT) }
      ],
      220
    )
    await wait(300)

    void animate(
      pointer,
      [{ transform: at(plus(grip, nudge)) }, { transform: at(drop) }],
      1350
    )
    const arrived = animate(
      ghost,
      [{ transform: at(lifted, TILT) }, { transform: at(to, TILT) }],
      1350
    )
    await wait(700)
    onStep('over')
    await arrived
    await wait(380)

    onStep('added')
    void animate(
      ghost,
      [
        { opacity: 0.96, transform: at(to, TILT) },
        {
          opacity: 0,
          transform: at(plus(to, { x: -60, y: 6 }), ' rotate(0deg)')
        }
      ],
      200,
      'ease-out'
    )
    await wait(200)

    onStep('opened')
    void animate(
      pointer,
      [
        { opacity: 1, transform: at(drop) },
        { opacity: 0, transform: at(plus(drop, { x: 60, y: 70 })) }
      ],
      600
    )
  }

  async function tapAdd() {
    const pointer = part('pointer')
    const button = addButton()
    const target = locate(button, 0.5, 0.5)

    await animate(
      pointer,
      [
        { opacity: 0, transform: at(plus(target, { x: -40, y: 90 })) },
        { opacity: 1, transform: at(target) }
      ],
      700
    )
    await wait(150)
    await animate(
      button,
      [
        { transform: 'none' },
        { transform: 'scale(0.92)' },
        { transform: 'none' }
      ],
      240
    )
    onStep('added')
    await wait(60)
    onStep('opened')
    void animate(pointer, [{ opacity: 1 }, { opacity: 0 }], 250)
  }

  async function play() {
    for (;;) {
      reset()
      await wait(700)
      await (phone ? tapAdd() : drag())
      await wait(3200)
      await animate(part('entry'), [{ opacity: 1 }, { opacity: 0 }], 250)
    }
  }

  function showStill() {
    const pointer = part('pointer')
    if (phone) {
      onStep('opened')
      const target = locate(addButton(), 0.5, 0.5)
      void animate(pointer, [{ opacity: 1, transform: at(target) }], 0)
      return
    }

    const { ghost, from, to, hold } = measureDrag()
    const middle = {
      x: from.x * 0.42 + to.x * 0.58,
      y: from.y * 0.42 + to.y * 0.58
    }
    onStep('over')
    void animate(ghost, [{ opacity: 0.96, transform: at(middle, TILT) }], 0)
    void animate(
      pointer,
      [{ opacity: 1, transform: at(plus(middle, hold)) }],
      0
    )
  }

  if (still) showStill()
  else
    play().catch((error: unknown) => {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        throw error
    })

  return reset
}
