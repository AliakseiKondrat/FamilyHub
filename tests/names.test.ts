import { describe, expect, it } from 'vitest'
import { blankState } from '../src/demo'
import { getState, replaceState } from '../src/store'
import { cleanRecipeNames } from '../src/screens/Recipes'
import { ask } from '../src/lib/ask'
import type { Recipe } from '../src/types'

const r = (id: string, title: string, x: Partial<Recipe> = {}) => ({ id, createdBy: 'a', createdAt: '', title, ingredients: [], steps: [], tags: [], cooked: 0, someday: false, ...x }) as unknown as Recipe
const post = 'Somebody &#x432; Instagram : "Best tray bake?!&#x1f958; So good RECIPE: &#x2022; 400g gnocchi &#x2022; 300g broccoli &#x2022; 300g tomatoes #mealprep"'

describe('a whole post in the name of a recipe', () => {
  it('is put right without opening Recipes, and the answers show the short name', () => {
    replaceState({ ...blankState(), me: 'a', recipes: [r('1', post), r('2', 'Борщ'), r('3', post, { ingredients: ['соль'] })] })
    cleanRecipeNames()
    const [a, b, c] = getState().recipes
    expect(a.title).toBe('Best tray bake')
    expect(a.ingredients).toHaveLength(3)
    expect(b.title).toBe('Борщ')
    expect(c.ingredients).toEqual(['соль'])
    expect(ask(getState(), 'Что приготовить?')).toMatchObject({ kind: 'list', items: ['Best tray bake', 'Борщ', 'Best tray bake'] })
  })
  it('changes nothing when every name is fine', () => {
    replaceState({ ...blankState(), me: 'a', recipes: [r('2', 'Борщ')] })
    const before = getState().recipes
    cleanRecipeNames()
    expect(getState().recipes).toBe(before)
  })
})
