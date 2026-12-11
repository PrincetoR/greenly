import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { giffarineCategory, GIFFARINE_CATEGORIES } from './categories';

describe('giffarineCategory', () => {
  it('16 หมวด และ key ไม่ซ้ำ', () => {
    assert.equal(GIFFARINE_CATEGORIES.length, 16);
    assert.equal(new Set(GIFFARINE_CATEGORIES.map((c) => c.key)).size, GIFFARINE_CATEGORIES.length);
  });
  it('คำในชื่อชนะกลุ่มของต้นทาง และกฎที่เฉพาะกว่ามาก่อน', () => {
    assert.equal(giffarineCategory('กิฟฟารีน ยาสีฟันสมุนไพรผสมสารสกัดจากดอกเก๊กฮวย', 'ความงามและของใช้ส่วนตัว'), 'oral');
    assert.equal(giffarineCategory('กิฟฟารีน กรานาดาชาวเวอร์ เจล', 'ความงามและของใช้ส่วนตัว'), 'body');
    assert.equal(giffarineCategory('กิฟฟารีน น้ำทับทิม กรานาดา', 'สุขภาพและคุณภาพชีวิต'), 'drink');
    assert.equal(giffarineCategory('แปรงสีฟันจูเนียร์ สำหรับเด็กอายุ 6 ถึง 12 ปี', 'ความงามและของใช้ส่วนตัว'), 'kids');
    assert.equal(giffarineCategory('แป้งหอมโรยตัว เจวาลิน', 'ความงามและของใช้ส่วนตัว'), 'fragrance');
    assert.equal(giffarineCategory('แป้งทอดกรอบ (ตราแฮปปี้ คิดเช่น)', 'อาหาร'), 'food');
    assert.equal(giffarineCategory('ไลท์อะเวย์ มิกซ์ แคโรทีนอยด์', null), 'supplement');
  });
  it('แยกกาแฟ/เครื่องดื่ม · ระงับกลิ่น/น้ำหอม · ลิปออกจากแต่งหน้า', () => {
    assert.equal(giffarineCategory('รอยัล คราวน์ เอส คอฟฟี่', 'สุขภาพและคุณภาพชีวิต'), 'coffee');
    assert.equal(giffarineCategory('กิฟฟารีน รอยัลคราวน์ ถั่งเช่า ผสมเห็ดหลินจือ สูตรไม่เติมน้ำตาล', 'สุขภาพและคุณภาพชีวิต'), 'coffee');
    assert.equal(giffarineCategory('มัทฉะ ลาเต้', 'สุขภาพและคุณภาพชีวิต'), 'drink');
    assert.equal(giffarineCategory('โรลออนระงับกลิ่นกาย ซีรีน', 'ความงามและของใช้ส่วนตัว'), 'deodorant');
    assert.equal(giffarineCategory('โคโลญจ์ ซีรีน', 'ความงามและของใช้ส่วนตัว'), 'fragrance');
    assert.equal(giffarineCategory('คริสตัลลีน ลิปสติก', 'เครื่องสำอาง'), 'lips');
    assert.equal(giffarineCategory('ลิปบาล์ม', 'เครื่องสำอาง'), 'lips');
    assert.equal(giffarineCategory('ครีมรองพื้น', 'เครื่องสำอาง'), 'makeup');
  });
  it('ของทาผิวในกลุ่มความงามไม่ถูกกฎอาหารเสริมดึงไป', () => {
    assert.equal(giffarineCategory('อะบาโลน คอลลาเจน-ไฮยา อาย ซีรั่ม', 'ความงามและของใช้ส่วนตัว'), 'face');
  });
  it('กลุ่มเกษตรเข้าเกษตรเสมอ · ชื่อไม่บอกใช้กลุ่ม', () => {
    assert.equal(giffarineCategory('รีเฟล็กท์ 1,000 ซีซี', 'เกษตร'), 'farm');
    assert.equal(giffarineCategory('จิงโกลา', 'สุขภาพและคุณภาพชีวิต'), 'supplement');
  });
});
