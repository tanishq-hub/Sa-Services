import {test} from 'node:test';
import assert from 'node:assert/strict';
import {calculateLoanBreakdown, calculatePrepaymentSavings, repaymentSchedule} from '../src/utils/finance.ts';
import {goalPlan,healthScore,monthlyBudget,reservePlan} from '../src/utils/planning.ts';

const near = (a,b) => assert.ok(Math.abs(a-b)<0.001, a+' vs '+b);

test('repayment reconciles principal, interest, fees and the last payment',()=>{
  for(const [amount,rate,years] of [[120000,0,1],[1000000,8.75,20],[10000000,30,30]]) {
    const loan = calculateLoanBreakdown(amount,rate,years,1);
    const rows = repaymentSchedule(amount,rate,years);
    assert.equal(rows.length,years*12);
    assert.equal(rows.at(-1).balance,0);
    near(rows[0].interest,amount*rate/1200);
    near(rows.reduce((sum,r)=>sum+r.principalPaid,0),amount);
    near(rows.reduce((sum,r)=>sum+r.interest,0),loan.totalInterest);
    near(loan.totalCostWithFee,loan.totalRepayment+amount/100);
  }
});

test('prepayments use the original EMI and reduce the term, including immediate payoff',()=>{
  assert.equal(repaymentSchedule(120000,0,1,10000,20000).length,5);
  const rows=repaymentSchedule(500000,11,5,5000,100000);
  const result=calculatePrepaymentSavings(500000,11,5,5000,100000);
  assert.equal(rows.length,result.newMonths);
  near(result.interestSaved+rows.reduce((sum,r)=>sum+r.interest,0),result.baseTotalInterest);
  assert.equal(calculatePrepaymentSavings(500000,11,5,0,500000).monthsSaved,60);
  assert.ok(rows.every(row=>row.balance>=0 && row.payment>0));
});

test('budget, target scoring and reserve gaps include shortfalls and zero saving',()=>{
  assert.equal(monthlyBudget(100,60,30,20).surplus,-10);
  assert.equal(healthScore(100,50,10,360,20,25,6).score,100);
  assert.equal(healthScore(100,100,100,0,20,30,6).score,10);
  assert.equal(reservePlan(100,6,599,0).monthsNeeded,null);
  assert.equal(reservePlan(100,6,601,0).monthsNeeded,0);
  assert.equal(reservePlan(100,6,190,100).monthsNeeded,5);
});

test('monthly goal deposits reach the target at zero and positive returns',()=>{
  near(goalPlan(1200,0,1,0).monthly,100);
  assert.equal(goalPlan(1200,2000,1,5).monthly,0);
  const plan=goalPlan(1000000,200000,8,7);
  let value=200000;
  for(let i=0;i<96;i++) value=value*(1+7/1200)+plan.monthly;
  near(value,1000000);
  near(plan.points.at(-1)[1],value);
});
