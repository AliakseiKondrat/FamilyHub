import { describe, expect, it } from 'vitest'
import { decodeEntities, isPost, readCaption } from '../supabase/functions/api/caption'
import { dishEmoji, isPlaceholder } from '../src/lib/dish'

describe('captions of saved recipes', () => {
  it('decodes every kind of entity', () => {
    expect(decodeEntities('&#x432; &#1074; &quot;f&#xfc;r&quot; &amp; &mdash; &unknown;')).toBe('в в "für" & — &unknown;')
    expect(decodeEntities('&#x1f958;')).toBe('🥘')
  })
  it('Instagram: name, ingredients and steps', () => {
    const c = readCaption('Anna Cook &#x432; Instagram : &quot;ЛЕНИВЫЕ ГОЛУБЦЫ ДОМА - проще не бывает &#x1f525;\n\nИнгредиенты:\n• 500 г фарша\n• 1 стакан риса\n• половина кочана капусты\n\nПриготовление:\n1. Смешать всё в миске и посолить.\n2. Запекать сорок минут.\n\n#рецепты #ужин&quot;')
    expect(c).toMatchObject({ title: 'Ленивые голубцы дома', sure: true, author: 'Anna Cook', ingredients: ['500 г фарша', '1 стакан риса', 'половина кочана капусты'] })
    expect(c.steps).toHaveLength(2)
  })
  it('a post squeezed into one line', () => {
    const c = readCaption('Some One в Instagram : "Beste Bowl! So lecker. REZEPT: • 200g Reis • 100g Brokkoli • 1 EL Öl #bowl #lecker"')
    expect(c.title).toBe('Beste Bowl! So lecker')
    expect(c.ingredients).toEqual(['200g Reis', '100g Brokkoli', '1 EL Öl'])
  })
  it('squeezed, with an emoji for a bullet and the story after the list', () => {
    const c = readCaption('Кто-то в Instagram : "ингредиенты: 🥬 рис 🥬 огурец для соуса: 🥬 сметана 🥬 соевый соус приготовление: 1. Рис отварить и остудить. #рис"')
    expect(c.ingredients).toEqual(['рис', 'огурец', 'сметана', 'соевый соус'])
    expect(c.steps).toEqual(['Рис отварить и остудить.'])
  })
  it('Facebook: counters go, the line above the list is the name', () => {
    const c = readCaption('11&#xa0;млн&#xa0;просмотров · 1&#xa0;млн&#xa0;реакций | Autumn is here\n\nPumpkin Soup\n\nINGREDIENTS\n* 1 pumpkin\n* 2 onions | Some Chef')
    expect(c).toMatchObject({ title: 'Pumpkin Soup', author: 'Some Chef', ingredients: ['1 pumpkin', '2 onions'] })
  })
  it('knows a post from a name', () => {
    expect(isPost('Борщ')).toBe(false)
    expect(isPost('Mac & cheese')).toBe(false)
    expect(isPost('Cook &#x432; Instagram : "…"')).toBe(true)
    expect(isPlaceholder('Видео-рецепт (Instagram)')).toBe(true)
    expect(isPlaceholder('Рецепт борща')).toBe(false)
  })
  it('a dish has its own picture', () => {
    expect(['Куриный суп', 'Лангош', 'Креветки в аэрогриле', 'Домашний хлеб', 'Курица в белом соусе с грибами и спагетти', 'Carbonara Benedict', 'Мясо на кебаб', 'бульдак'].map((title) => dishEmoji({ title })))
      .toEqual(['🍲', '🍕', '🍤', '🍞', '🍝', '🍝', '🥙', '🍜'])
    expect(dishEmoji({ title: 'Бала баяна', tags: ['десерт', 'бразилия'] })).toBe('🍮')
  })
})
