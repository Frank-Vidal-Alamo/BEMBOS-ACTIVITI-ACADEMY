import assert from 'node:assert/strict'
import test from 'node:test'
import { canNavigateToStep, canOpenProductReview, continueProductStep } from './productFlow.js'

test('a required step cannot advance without a selection',()=>{
  assert.deepEqual(continueProductStep(0,5,true,0),{type:'invalid'})
})

test('continuation advances exactly one step, including through optional steps',()=>{
  assert.deepEqual(continueProductStep(1,5,true,1),{type:'advance',nextStep:2})
  assert.deepEqual(continueProductStep(3,5,false,0),{type:'advance',nextStep:4})
})

test('confirmation is available only from the fifth step',()=>{
  assert.equal(canOpenProductReview(3,5),false)
  assert.deepEqual(continueProductStep(4,5,false,0),{type:'review'})
  assert.equal(canOpenProductReview(4,5),true)
})

test('navigation cannot jump forward but allows revisiting completed steps',()=>{
  assert.equal(canNavigateToStep(1,2),false)
  assert.equal(canNavigateToStep(4,0),true)
})
