import { BaseModel, Cast, CastArray, CastObject } from '../src';

class NestedChild extends BaseModel {
    @Cast('string')
    name!: string;
}

class TestModel extends BaseModel {
    @Cast('string[]')
    tags!: string[];

    @Cast('number[]')
    scores!: number[];

    @Cast('boolean[]')
    flags!: boolean[];

    @Cast('object')
    metadata!: Record<string, any>;

    @Cast('raw')
    rawPayload!: any;

    @CastObject(() => NestedChild)
    child!: NestedChild;

    @CastArray(() => NestedChild)
    children!: NestedChild[];
}

describe('Primitive Arrays, Objects, and Raw Casting', () => {
    it('should cast string[], number[], boolean[], object, and raw correctly', () => {
        const payload = {
            tags: ['vue', 'nuxt', 123, null, undefined],
            scores: [10, '20', 30.5, 'invalid', null],
            flags: [true, 'true', 1, 'false', 0, false],
            metadata: { key1: 'value1', key2: 42 },
            rawPayload: { unconstrained: [1, 2, 3] },
        };

        const model = new TestModel().assign(payload);

        expect(model.tags).toEqual(['vue', 'nuxt', '123']);
        expect(model.scores).toEqual([10, 20, 30.5]);
        expect(model.flags).toEqual([true, true, true, false, false, false]);
        expect(model.metadata).toEqual({ key1: 'value1', key2: 42 });
        expect(model.rawPayload).toEqual({ unconstrained: [1, 2, 3] });
    });

    it('should safely ignore non-array values for array types and non-objects for object type', () => {
        const payload = {
            tags: 'not-an-array',
            scores: 123,
            flags: 'invalid',
            metadata: 'not-an-object',
        };

        const model = new TestModel().assign(payload);

        expect(model.tags).toBeUndefined();
        expect(model.scores).toBeUndefined();
        expect(model.flags).toBeUndefined();
        expect(model.metadata).toBeUndefined();
    });

    it('should preserve already instantiated BaseModel objects in CastObject and CastArray', () => {
        const preInstantiatedChild = new NestedChild().assign({ name: 'Alpha' });
        const preInstantiatedChildren = [
            new NestedChild().assign({ name: 'Beta' }),
            new NestedChild().assign({ name: 'Gamma' }),
        ];

        const model = new TestModel().assign({
            child: preInstantiatedChild,
            children: preInstantiatedChildren,
        });

        expect(model.child).toBe(preInstantiatedChild);
        expect(model.child.name).toBe('Alpha');
        expect(model.children[0]).toBe(preInstantiatedChildren[0]);
        expect(model.children[1]).toBe(preInstantiatedChildren[1]);
        expect(model.children[0].name).toBe('Beta');
        expect(model.children[1].name).toBe('Gamma');
    });
});
