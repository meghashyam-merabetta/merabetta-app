import test from 'node:test';
import assert from 'node:assert/strict';
import { productDetails } from '../src/services/product-details.ts';
test('nested specifications and pack values remain visible', () => {
 const result = productDetails({ sku:'ABC', attributes:{size:'Large',pack_of:2,dimensions:{length:'20 cm',width:'5 cm'},material:['Cotton','Nylon'],source_attributes:{fit:'Regular'},notes:''} });
 assert.deepEqual(result,[{label:'Size',value:'Large'},{label:'Material',value:'Cotton, Nylon'},{label:'Pack of',value:'2'},{label:'Dimensions \u00b7 Length',value:'20 cm'},{label:'Dimensions \u00b7 Width',value:'5 cm'},{label:'Fit',value:'Regular'}]);
});
test('JSON specifications and empty values', () => {
 assert.deepEqual(productDetails({attributes:{specifications:'{"weight":"2 kg"}',colour:null,washable:false}}),[{label:'Specifications \u00b7 Product weight',value:'2 kg'},{label:'Washable',value:'No'}]);
});
test('requested fields appear first and missing values are omitted', () => {
 assert.deepEqual(productDetails({attributes:{ideal_for:'Adults',product_weight:'500 g',colour:'Blue',size:'',material:'Cotton'}}),[{label:'Color',value:'Blue'},{label:'Material',value:'Cotton'},{label:'Product weight',value:'500 g'},{label:'Ideal for',value:'Adults'}]);
});

test('SKU is not displayed from product or nested attributes', () => { assert.deepEqual(productDetails({sku:'ABC',attributes:{sku:'ABC',specifications:{SKU:'ABC',size:'L'}}}),[{label:'Specifications \u00b7 Size',value:'L'}]); });

test('Amazon product type is hidden in top-level and nested attributes', () => { assert.deepEqual(productDetails({attributes:{amazon_product_type:'X',specifications:{amazonProductType:'Y',material:'Cotton'}}}),[{label:'Specifications \u00b7 Material',value:'Cotton'}]); });

test('target audience is hidden at every attribute level', () => { assert.deepEqual(productDetails({attributes:{target_audience:'Adults',specifications:{targetAudience:'All',material:'Cotton'}}}),[{label:'Specifications \u00b7 Material',value:'Cotton'}]); });

test('duplicate color and warranty values appear only once', () => { assert.deepEqual(productDetails({attributes:{color:'Silver',colour:'Silver',warranty_description:'1 year',warranty:'1 year'}}),[{label:'Color',value:'Silver'},{label:'Warranty',value:'1 year'}]); });
